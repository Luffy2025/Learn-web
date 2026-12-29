// Sunrise World's feature: Build. Play ⇄ Build, the build panel (the tray of
// things by kind, Grid and Free, Paint, Height, Turn, Copy, Delete, Undo),
// the example garden, Build at home, and the hotbar (your things, ready to
// put down: tap one or press 1 to 9). build.js places and picks in 3D;
// garden.js lays out the example garden. (Sunrise's own names, like Server and the Maker's, are read directly:
// they're the app's, typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)
// (what these functions keep on themselves between calls)
worldHotbarShow.made = undefined;
worldHotbarShow.sizes = undefined;
worldHotbarOf.timer = undefined;
worldBuildRedraw.watching = undefined;
worldShowTray.now = undefined;
worldShowTray.ticket = undefined;
worldShowTray.group = undefined;

// ----- Play and Build -----
// Build at home: furniture and the like (no trees or cars), floors and wallpaper (no height)
function worldBuildForPlace() {
  const inside = Boolean((game.map || {}).indoor);
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => (b.hidden = inside && ["nature", "outdoors", "animals"].includes(b.dataset.cat)));
  document.querySelector('#worldBuildPanel [data-tool="height"]').hidden = inside;
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach(function (b) {
    const p = b.dataset.paint;
    b.hidden = inside ? !["f", "k", "c", "."].includes(p) : p === "c";
    b.querySelector("span:last-child").textContent = p === "." ? (inside ? "No floor" : "Water") : b.querySelector("span:last-child").textContent;
  });
  document.querySelectorAll("#worldWallpapers [data-wallpaper]").forEach((b) => b.setAttribute("aria-pressed", String(Boolean(game.shown && game.shown.home && game.shown.wallpaper() === b.dataset.wallpaper))));
}

// Build's own parts on the screen as they should be now (game.redraw): its panel,
// its button (Build ⇄ Play), the hotbar (made again after World stopped)
function worldBuildRedraw() {
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  const building = game.mode === "build";
  $id("worldBuildPanel").hidden = !building;
  // (the stick sits just above the build panel, however tall it is)
  if (building && !worldBuildRedraw.watching && typeof ResizeObserver === "function") {
    worldBuildRedraw.watching = new ResizeObserver(() => $id("worldApp").style.setProperty("--world-build-h", $id("worldBuildPanel").offsetHeight + "px"));
    worldBuildRedraw.watching.observe($id("worldBuildPanel"));
  }
  if (!game.shown) worldHotbarShow.made = ""; // (World stopped: made again next time)
  worldHotbarShow();
  const button = $id("worldBuildButton");
  button.textContent = "";
  button.append(iconElement(building ? "person-standing" : "hammer"));
  const words = document.createElement("span");
  words.textContent = building ? "Play" : "Build";
  button.append(words);
  button.title = building ? "Back to playing" : "Build";
  button.setAttribute("aria-label", button.title);
  button.classList.toggle("on", building);
  worldBuildWait(game.ask("together").peopleHere() || []);
}
// Someone else here is building: the Build button says to wait (people:changed, and at each redraw)
function worldBuildWait(people) {
  const button = document.getElementById("worldBuildButton");
  const builder = people.find((p) => p.building);
  if (!button) return;
  button.classList.toggle("wait", Boolean(builder) && game.mode !== "build");
  if (builder && game.mode !== "build") button.title = builder.name + " is building: your turn after";
}
async function worldEnterBuild() {
  if (!game.shown || game.mode === "build") return;
  if ((Boolean(game.map) && game.session !== "own") && !game.canBuild) return;
  const builder = game.ask("together").builder();
  if (builder) {
    game.app.say((builder.name || "Someone") + " is building: you can build when they've finished.", false, true);
    setTimeout(() => game.app.say(""), 4000);
    return;
  }
  game.ask("together").setBuilding(true);
  let build;
  try {
    build = await import("./build.js");
  } catch (problem) {
    return game.app.say("Couldn't open Build mode: " + friendlyError(problem), false, true);
  }
  if (!game.shown || game.mode === "build") return;
  if (game.me) game.me.pause(true, true); // (you can walk about while you build)
  game.setMode("build"); // (each feature hears it in order: Adventures stops its rules…)
  worldBuildForPlace();
  game.builder = build.startBuilding(game.shown, { surface: document.getElementById("worldView"), onChange: worldBuildChanged, onEdit: () => game.save.soon(), canUse: (id) => game.owned.owns(id), lockedWords: (id) => (game.owned.earnedFrom(id) ? "From " + game.owned.earnedFrom(id).words + ": get it there first, then you can have more." : "That's from the shop: buy it first (the coin button), then you can have more."), isFarm: (e) => Boolean(game.ask("garden").isFarmBed && game.ask("garden").isFarmBed(e)) });
  const find = /** @type {HTMLInputElement | null} */ (document.getElementById("worldFind"));
  if (find) find.value = ""; // (Build opens on a kind, not an old search)
  worldShowTray((game.map || {}).indoor ? (["nature", "outdoors"].includes(worldShowTray.now) || !worldShowTray.now ? "furniture" : worldShowTray.now) : worldShowTray.now || "nature");
  worldBuildChanged(game.builder.state());
}
// The example garden (js/world/garden.js), as a starting layout round your
// cottage: asked first, then put down in Build as one step Undo takes away
const worldCanGarden = () => Boolean(game.world && game.shown && !(Boolean(game.map) && game.session !== "own") && !(game.map || {}).big && !(game.map || {}).preview && !(game.map || {}).indoor);
async function worldAddGarden() {
  if (!worldCanGarden()) return;
  // (your cottage: the one you come home to)
  const cottageNow = () => game.shown && game.shown.entries.find((e) => e.a === "sunrise.cottage");
  if (!cottageNow()) return tellUser("Put your cottage down first", { words: "The garden goes round your cottage. Put one down in Build → Build, then come back here." });
  const yes = await askYesNo("Add the example garden?", {
    words: "A garden round your cottage, like the Nature preview's: stone paths, a fountain courtyard, flower beds, a seating terrace, a dining pergola, lanterns and trees. Things you've built stay where they are, and the garden goes round them. Trees, rocks and flowers in the way (yours too) move aside, and the paths go over grass and sand only. Undo (in Build) takes it all away again and brings them back.",
    yes: "Add the garden",
  });
  const cottage = cottageNow(); // (looked for again: it may have moved while you were asked)
  if (!yes || !worldCanGarden() || !cottage) return;
  await worldEnterBuild();
  if (!game.builder) return;
  let garden;
  try {
    garden = await import("../../land/garden.js");
  } catch (problem) {
    return game.app.say("Couldn't add the garden: " + friendlyError(problem), false, true);
  }
  game.app.say("Planting the garden…", true);
  const plan = garden.gardenPlan({ x: cottage.x, z: cottage.z, r: cottage.r }, (i, j) => {
    const t = game.shown.tileAt(i, j);
    return t ? t.kind : null;
  });
  let done;
  try {
    done = await game.builder.layout(plan, [cottage]);
  } catch (problem) {
    return game.app.say("Couldn't finish the garden: " + friendlyError(problem) + " Undo takes away what went in.", false, true);
  }
  if (!done.added) return game.app.say("There was no room for the garden round your cottage.", false, true);
  // (standing where something went, like the fountain: onto the path in front of your door)
  const you = game.me && game.me.spot();
  if (you) {
    const [ox, oz] = game.shown.toScene(0, 0);
    const blocked = game.shown.thingsNear(you.x - ox, you.z - oz, 0.2).some((e) => e.a !== "sunrise.cottage" && !/^nature\./.test(e.a));
    if (blocked) game.me.goTo(...game.shown.toScene(cottage.x + Math.sin(cottage.r) * 3.2, cottage.z + Math.cos(cottage.r) * 3.2), cottage.r);
  }
  game.app.say("Your garden is in" + (done.skipped ? " (" + done.skipped + " pieces left out, where you'd built things)" : "") + ". Undo takes it away again.");
  setTimeout(() => /garden is in/.test((document.getElementById("worldNote") || {}).textContent || "") && game.app.say(""), 8000);
}
function worldLeaveBuild() {
  if (game.mode !== "build") return;
  game.ask("together").setBuilding(false);
  if (game.builder) game.builder.stop();
  game.builder = null;
  if (game.me) {
    game.me.pause(false);
    game.me.follow();
  }
  game.setMode("play"); // (Adventures starts its rules again…)
  game.save.now();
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
// Smaller groups inside the big kinds: a thing goes in the first group whose words fit its id or
// name; the last group has the rest. A group with nothing in it doesn't show
/** @type {Record<string, [string, string, RegExp][]>} */
const worldGroups = {
  nature: [["trees", "Trees", /^(?!.*stump).*(tree|pine|wisteria|palm)/], ["bushes", "Bushes", /bush|hedge|fern/], ["flowers", "Flowers & plants", /flower|plant|border|bed|tulip|lavender|sunflower|hydrangea|lil(y|ies)|cactus|succulent/], ["rocks", "Rocks & water", /rock|waterfall|reeds|pond/], ["more", "Logs & more", /./]],
  build: [["houses", "Houses", /village\.|cottage|house|bakery|tower/], ["walls", "Walls & roofs", /wall|roof|door|stairs|window/], ["fences", "Fences & paths", /fence|gate|railing|arch|dock|path|bridge/], ["more", "More", /./]],
  furniture: [["lights", "Lights", /lamp|light/], ["beds", "Beds", /bed|nightstand/], ["seats", "Seats", /chair|couch|sofa|stool|pouf|bench/], ["tables", "Tables & desks", /table|desk/], ["storage", "Storage", /shelf|cabinet|dresser|wardrobe/], ["kitchen", "Kitchen & bath", /kitchen|stove|bath|counter|sink/], ["more", "More", /./]],
  decorations: [["pictures", "Pictures", /picture/], ["rugs", "Rugs & pillows", /rug|pillow/], ["plants", "House plants", /plants\.|monstera|succulent|pothos|cactus/], ["books", "Books", /book/], ["lanterns", "Lanterns", /lantern|lamp|light|candle/], ["more", "More", /./]],
  outdoors: [["garden", "Garden", /garden\.|bench|fountain|gazebo|pergola|trellis|planter|picnic/], ["cars", "Cars", /city\.car/], ["town", "Town", /city\./], ["landmarks", "Landmarks", /landmark|market|windmill|clock|well|arch|bridge/], ["more", "More", /./]],
};
/** @param {string} cat @param {{ id: string, name: string }} item */
const worldGroupOf = (cat, item) => {
  const text = (item.id + " " + item.name).toLowerCase();
  const found = (worldGroups[cat] || []).find(([, , words]) => words.test(text));
  return found ? found[0] : null;
};
async function worldTrayItems(cat) {
  const kind = worldCategories.find((c) => c.id === cat);
  if (cat === "adventure") {
    const made = game.parts.view.madeItems.filter((i) => i.category === "adventure");
    return [{ id: "example-treasure", name: "Treasure hunt (an example)", example: true }].concat(made);
  }
  if (cat === "models") {
    // Model Maker first, then the models you've made (their own pictures)
    const mine = await game.ask("model-maker").models();
    // (grouped by their category: furniture, decorations, buildings…; then by name)
    const order = ["furniture", "decoration", "building", "nature", "lights", "toys", "other"];
    const catOf = (m) => (order.includes(m.cat) ? m.cat : "other"); // (its kind: the list brings it, not the parts)
    const sorted = mine.slice().sort((a, b) => order.indexOf(catOf(a)) - order.indexOf(catOf(b)) || String(a.name).localeCompare(String(b.name)));
    return [{ id: "model-maker", name: "Model Maker", maker: true }].concat(
      sorted.map((m) => ({ id: "custom." + m.id, name: m.name, w: 1, picture: m.thumbnail, about: catOf(m) + (Array.isArray(m.tags) ? m.tags : []).map((t) => " #" + t).join("") })),
    );
  }
  const made = game.parts.view.madeItems.filter((i) => i.category === cat);
  let registry = { items: [] };
  try {
    registry = await (await game.app.module("render/assets.js")).loadRegistry(game.parts.assetsBase);
  } catch (problem) {
    // (offline: the things made in code still show)
  }
  const seen = {};
  // (the old city bench: the cosy bench is in its place)
  // (a thing with its tray picture made once (`thumb`, tools/blender/tray_pictures.py): that few-KB picture, never its
  // whole model loaded to draw one (the farm's event things: 28 models, about 2 MB on a phone))
  return made.concat(registry.items.filter((i) => i.tray !== false && i.id !== "city.bench" && kind.from.includes(i.category)).map((i) => ({ id: i.id, name: worldNiceName(i.name, seen), w: i.w, picture: i.thumb ? registry.base + i.thumb : undefined })));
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
// The words in the search box (none: the kind picked shows)
const worldFindWords = () => {
  const box = /** @type {HTMLInputElement | null} */ (document.getElementById("worldFind"));
  return box ? box.value.trim().toLowerCase() : "";
};
// Every thing, in every kind you can use here, whose name (or id, kind or group) has all the words
// typed ("trees": tree too). The ones whose names start with them first
async function worldFindItems(text) {
  const words = text.split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
  const inside = Boolean((game.map || {}).indoor);
  const kinds = worldCategories.filter((c) => !(inside && ["nature", "outdoors", "animals"].includes(c.id)));
  const lists = await Promise.all(kinds.map((c) => worldTrayItems(c.id).catch(() => [])));
  const seen = new Set();
  const found = [];
  lists.forEach(function (items, n) {
    const kind = kinds[n];
    for (const item of items) {
      if (item.maker || item.example || seen.has(item.id)) continue;
      const group = (worldGroups[kind.id] || []).find(([g]) => g === worldGroupOf(kind.id, item));
      const hay = [item.name, item.id.replace(/[._@]/g, " "), kind.name, group && group[0] !== "more" ? group[1] : "", item.about || ""].join(" ").toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
      seen.add(item.id);
      const name = item.name.toLowerCase();
      const rank = name.startsWith(words[0]) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2;
      found.push({ item: Object.assign({}, item, { about: item.about || kind.name }), rank, n: found.length });
    }
  });
  return found.sort((a, b) => a.rank - b.rank || a.n - b.n).map((f) => f.item);
}
// The tray: the kind picked (cat), in its group (worldShowTray.group); or, with words in the search box,
// what they find in every kind
async function worldShowTray(cat, group) {
  if (cat !== worldShowTray.now) worldShowTray.group = "all";
  if (group) worldShowTray.group = group;
  worldShowTray.now = cat;
  const find = worldFindWords();
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => b.setAttribute("aria-pressed", String(!find && b.dataset.cat === cat)));
  const tray = document.getElementById("worldTray");
  const groupsBar = document.getElementById("worldGroups");
  const ticket = (worldShowTray.ticket = (worldShowTray.ticket || 0) + 1);
  let items = find ? await worldFindItems(find) : await worldTrayItems(cat);
  // (decision 0012: the things earned by play known first (never shown free by accident); a locked one last, or left out
  // with "Hide things to get")
  await Promise.race([game.owned.earnedReady, new Promise((r) => setTimeout(r, 4000))]);
  if (ticket !== worldShowTray.ticket) return;
  const toGet = (i) => Boolean(game.owned.earnedFrom(i.id)) && !game.owned.owns(i.id);
  const hiding = game.device.get("hideToGet") === "on";
  // (the "Hide things to get" button: shown while there's something to get here, or it's on; a device choice)
  let hide = /** @type {HTMLButtonElement | null} */ (document.getElementById("worldHideToGet"));
  if (!hide) {
    hide = document.createElement("button");
    hide.type = "button";
    hide.id = "worldHideToGet";
    hide.className = "worldHideToGet";
    hide.textContent = "Hide things to get";
    hide.addEventListener("click", () => {
      game.device.set("hideToGet", game.device.get("hideToGet") === "on" ? "off" : "on");
      worldShowTray(worldShowTray.now);
    });
    groupsBar.after(hide);
  }
  hide.hidden = !hiding && !items.some(toGet);
  hide.setAttribute("aria-pressed", String(hiding));
  items = hiding ? items.filter((i) => !toGet(i)) : items.filter((i) => !toGet(i)).concat(items.filter(toGet));
  // (the kind's groups: All and each group that has something in it)
  const groups = find ? [] : (worldGroups[cat] || []).filter(([g]) => items.some((i) => worldGroupOf(cat, i) === g));
  if (!groups.some(([g]) => g === worldShowTray.group)) worldShowTray.group = "all";
  groupsBar.textContent = "";
  groupsBar.hidden = groups.length < 2;
  document.getElementById("worldThingsPart").classList.toggle("worldNoGroups", groupsBar.hidden);
  if (!groupsBar.hidden) {
    for (const [g, name] of [["all", "All"], ...groups]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.group = g;
      b.textContent = name;
      b.setAttribute("aria-pressed", String(g === worldShowTray.group));
      b.addEventListener("click", () => worldShowTray(cat, g));
      groupsBar.appendChild(b);
    }
    if (worldShowTray.group !== "all") items = items.filter((i) => i.maker || i.example || worldGroupOf(cat, i) === worldShowTray.group);
  }
  tray.textContent = "";
  tray.scrollLeft = 0;
  tray.scrollTop = 0;
  if (find && !items.length) {
    const none = document.createElement("p");
    none.className = "worldTrayEmpty";
    none.textContent = "Nothing called \u201c" + find + "\u201d. Try another word, like tree, chair or lamp.";
    tray.appendChild(none);
  }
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
    const sale = game.owned.item(item.id);
    if (sale && !game.owned.owns(item.id)) {
      // (from the shop: tap to see it there)
      b.classList.add("locked");
      b.title = item.name + ": " + sale.price + " coins in the shop";
      const price = document.createElement("em");
      price.className = "worldPrice";
      price.append(iconElement("coins"), document.createTextNode(" " + sale.price));
      b.append(price);
    }
    // (decision 0012: earned by play and not yours yet: a padlock and where, seen and spoken; never the coins Shop)
    const from = game.owned.earnedFrom(item.id);
    if (from && !game.owned.owns(item.id)) {
      b.classList.add("locked", "worldEarnedLocked");
      b.title = item.name + ": from " + from.words;
      b.setAttribute("aria-label", item.name + ", locked: from " + from.words);
      const where = document.createElement("em");
      where.className = "worldEarnedFrom";
      where.append(iconElement("lock"), document.createTextNode(" To get"));
      b.append(where);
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
      if (!game.builder) return;
      if (item.maker) return game.ask("model-maker").openModelMaker();
      if (item.example) return game.ask("adventures").placeTreasureHunt();
      const earnedFrom = game.owned.earnedFrom(item.id);
      if (earnedFrom && !game.owned.owns(item.id))
        return game.ask(earnedFrom.feature).whereToEarn(item.id, () => {
          const again = /** @type {HTMLElement} */ (document.querySelector('#worldTray [data-item="' + item.id + '"]')); // (bought meanwhile: the tray drawn again)
          if (again) again.focus();
        });
      if (game.owned.item(item.id) && !game.owned.owns(item.id)) return game.ask("coins").openCoins("shop", item.id);
      // (your Sunrise things: which drawing, game… first; tapping it again stops placing)
      if (item.shows && game.builder.state().picked !== item.id) {
        const ref = await game.ask("things").chooseLink(item.id);
        if (!ref || !game.builder) return;
        return game.builder.pickTray({ id: item.id, w: item.w, name: item.name, ref });
      }
      game.builder.pickTray({ id: item.id, w: item.w, name: item.name });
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
      if (ticket !== worldShowTray.ticket || !game.builder) return;
      const url = await game.builder.picture(item.id, item.w);
      if (url) img.src = url;
    });
  }
  if (game.builder) worldBuildChanged(game.builder.state());
}
function worldBuildPanelSetUp() {
  const panel = document.getElementById("worldBuildPanel");
  const icons = { things: "shapes", paint: "paint-roller", height: "mountain", change: "image", edit: "wand-sparkles", rules: "zap", turn: "rotate-cw", copy: "copy", delete: "trash-2", done: "check" };
  panel.querySelectorAll("[data-tool]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.tool]));
    b.addEventListener("click", () => game.builder && game.builder.tool(b.dataset.tool));
  });
  panel.querySelectorAll("[data-do]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.do]));
    b.addEventListener("click", function () {
      if (!game.builder) return;
      if (b.dataset.do === "change") game.ask("things").changeLink();
      if (b.dataset.do === "edit" && game.builder.selected()) game.ask("model-maker").openModelMaker(game.builder.selected().a.slice(7));
      if (b.dataset.do === "rules" && game.builder.selected()) game.ask("adventures").openRules(game.builder.selected());
      if (b.dataset.do === "turn") game.builder.turn();
      if (b.dataset.do === "copy") game.builder.copy();
      if (b.dataset.do === "delete") game.builder.remove();
      if (b.dataset.do === "done") game.builder.select(null);
    });
  });
  setIconLabel(document.getElementById("worldUndo"), "undo-2");
  setIconLabel(document.getElementById("worldRedo"), "redo-2");
  document.getElementById("worldUndo").addEventListener("click", () => game.builder && game.builder.undo());
  document.getElementById("worldRedo").addEventListener("click", () => game.builder && game.builder.redo());
  // (the search box: what you type finds things in every kind; tapping a kind empties it)
  const find = /** @type {HTMLInputElement} */ (document.getElementById("worldFind"));
  find.previousElementSibling.appendChild(iconElement("search"));
  let findSoon = 0;
  find.addEventListener("input", function () {
    clearTimeout(findSoon);
    findSoon = window.setTimeout(() => game.builder && worldShowTray(worldShowTray.now || "nature"), 150);
  });
  find.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && find.value) {
      e.stopPropagation();
      find.value = "";
      worldShowTray(worldShowTray.now || "nature");
    }
    if (e.key === "Enter") find.blur(); // (a phone's keyboard goes away; the things found stay)
  });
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
    b.addEventListener("click", function () {
      find.value = "";
      worldShowTray(c.id);
    });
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
  grid.addEventListener("click", () => game.builder && game.builder.grid(!game.builder.state().grid));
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
    b.addEventListener("click", () => game.builder && game.builder.paint(p.id));
    paintsPart.appendChild(b);
  }
  // (each paint shows its painted look: the same pictures the ground uses)
  game.app.module("render/paint.js")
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
      if (!game.shown || !game.shown.home) return;
      game.shown.setWallpaper(id);
      papers.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      game.save.soon();
    });
    papers.appendChild(b);
  }
  paintsPart.after(papers);
  document.querySelector('#worldHeightPart [data-height="1"]').prepend(iconElement("arrow-up"));
  document.querySelector('#worldHeightPart [data-height="-1"]').prepend(iconElement("arrow-down"));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.addEventListener("click", () => game.builder && game.builder.height(Number(b.dataset.height))));
  // (the brush: how wide, and how strong; a soft, natural edge)
  document.querySelectorAll("#worldBrushPart [data-brush]").forEach((b) => b.addEventListener("click", () => game.builder && game.builder.brush(Number(b.dataset.brush), 0)));
  document.querySelectorAll("#worldBrushPart [data-strength]").forEach((b) => b.addEventListener("click", () => game.builder && game.builder.brush(0, Number(b.dataset.strength))));
  // Keys, on a computer
  document.addEventListener("keydown", function (e) {
    if (currentScreen !== "world" || game.mode !== "build" || !game.builder || document.getElementById("worldModelMaker")) return;
    const t = e.target;
    if ((t && (/** @type {HTMLElement} */ (t).isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(/** @type {HTMLElement} */ (t).tagName))) || document.querySelector("dialog[open]")) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (ctrl && key === "z" && !e.shiftKey) game.builder.undo();
    else if (ctrl && (key === "y" || (key === "z" && e.shiftKey))) game.builder.redo();
    else if (!ctrl && (e.key === "Delete" || e.key === "Backspace")) game.builder.remove();
    else if (!ctrl && key === "r") game.builder.turn();
    else if (e.key === "Escape") {
      if (game.builder.state().picked) game.builder.pickTray(null);
      else game.builder.select(null);
    } else return;
    e.preventDefault();
  });
}
// What Build mode is doing → the panel and the hint
// Every thing's name by its id (from the same lists the tray and the search use), so a selected thing's name and id
// show in the hint and can be searched for (the search finds ids too). Filled once, then the hint is written again
/** @type {Map<string, string>} */
const worldThingNames = new Map();
let worldThingNamesFilling = null;
function worldThingName(id) {
  if (worldThingNames.has(id)) return worldThingNames.get(id);
  if (!worldThingNamesFilling)
    worldThingNamesFilling = Promise.all(worldCategories.map((c) => worldTrayItems(c.id).catch(() => [])).concat([worldUntrayed()])).then(function (lists) {
      for (const list of lists) for (const item of list) if (!worldThingNames.has(item.id)) worldThingNames.set(item.id, item.name);
      if (game.builder) worldBuildChanged(game.builder.state());
    });
  return null;
}
// (the things never in the tray (the farm's field, a crop…): their names from the registry too, for the hint)
async function worldUntrayed() {
  try {
    const registry = await (await game.app.module("render/assets.js")).loadRegistry(game.parts.assetsBase);
    return registry.items.filter((i) => i.tray === false).map((i) => ({ id: i.id, name: i.name }));
  } catch (problem) {
    return [];
  }
}
function worldBuildChanged(s) {
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  document.querySelectorAll("#worldBuildPanel [data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === s.tool)));
  $id("worldThingsPart").hidden = s.tool !== "things";
  $id("worldPaintPart").hidden = s.tool !== "paint";
  $id("worldWallpapers").hidden = s.tool !== "paint" || !(game.shown && game.shown.home);
  $id("worldHeightPart").hidden = s.tool !== "height";
  $id("worldBrushPart").hidden = (s.tool !== "paint" && s.tool !== "height") || Boolean(game.shown && game.shown.home);
  document.querySelectorAll("#worldBrushPart [data-brush]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.brush) === s.brush)));
  document.querySelectorAll("#worldBrushPart [data-strength]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.strength) === s.strength)));
  document.querySelectorAll("#worldTray [data-item]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.item === s.picked)));
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.paint === s.paint)));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.height) === s.height)));
  $id("worldGrid").setAttribute("aria-pressed", String(s.grid));
  $id("worldThingBar").hidden = !s.selected || s.tool !== "things";
  $id("worldThingBar").querySelector('[data-do="change"]').hidden = !game.ask("things").linkedItem(s.selected);
  $id("worldThingBar").querySelector('[data-do="edit"]').hidden = !/^custom\./.test(s.selected || "");
  // (your farm's field: moved and turned, never copied or deleted)
  $id("worldThingBar").querySelector('[data-do="copy"]').hidden = Boolean(s.farm);
  $id("worldThingBar").querySelector('[data-do="delete"]').hidden = Boolean(s.farm);
  /** @type {HTMLButtonElement} */ ($id("worldUndo")).disabled = !s.canUndo;
  /** @type {HTMLButtonElement} */ ($id("worldRedo")).disabled = !s.canRedo;
  const nameOf = (id) => {
    const b = document.querySelector('#worldTray [data-item="' + id + '"]');
    return b ? b.title : "it";
  };
  const paintName = { g: "grass", s: "sand", p: "path", d: "soil", k: "stone", f: "wood floor", ".": "water" }[s.paint];
  let words = s.message;
  // (a thing selected: its name and its id first (search for either), then what you can do)
  const selectedIs = s.selected ? (worldThingName(s.selected) || nameOf(s.selected).replace(/^it$/, "")) : "";
  if (!words && s.tool === "things") words = s.picked ? "Tap the ground to put " + nameOf(s.picked) + " there. Tap it below again to stop." : s.selected ? (selectedIs ? selectedIs + " \u00b7 " : "") + s.selected + ". Drag it, or an arrow, to move it; drag round the ring to turn it. " + (s.farm ? "Or Turn. It's your farm's: it can't be copied or deleted." : "Or Turn, Copy, Delete.") : "Pick something below, then tap the ground. Tap a thing on your island to change it.";
  if (!words && s.tool === "paint") words = "Drag over the ground to paint it " + paintName + (s.paint === "." ? " (a pond, or more sea)." : ". Paint on the sea to make more land.");
  if (!words && s.tool === "height") words = "Drag over the ground to " + (s.height > 0 ? "raise it a step. Jump up, or put Stairs." : "lower it a step.");
  $id("worldBuildHint").textContent = words;
}


// ----- The hotbar: your things, ready to put down (tap one, or press 1 to 9) -----
// The things you last picked in Build (this device; your island and your home each have their own)
const worldHotbarFirst = {
  island: [["nature.tree", "Tree", 1], ["nature.flowers", "Flowers", 1], ["nature.bush", "Bush", 1], ["sunrise.lantern", "Garden lantern", 1], ["kit.bench", "Cosy bench", 1], ["kit.fence", "Fence", 1], ["kit.bed_tulips", "Tulip bed", 1], ["kit.bed_hydrangea", "Hydrangeas", 1], ["kit.arch_roses", "Rose arch", 1]],
  home: [["furniture.table_small", "Small table", 0.9], ["furniture.chair_A_wood", "Wood chair", 0.72], ["furniture.rug_oval_B", "Rug", 2.55], ["furniture.shelf_A_small", "Shelf", 0.85], ["furniture.bed_single_B", "Bed", 2.1], ["furniture.lamp_table", "Table lamp", 0.85], ["furniture.cactus_small_A", "Cactus", 0.42], ["furniture.pictureframe_standing_A", "Picture frame", 0.42], ["furniture.book_set", "Books", 0.66]],
};
const worldHotbarKey = () => (game.world ? game.world.id + ((game.map || {}).indoor ? ":home" : "") : "");
function worldHotbarList() {
  let kept = null;
  try {
    kept = game.device.getJSON("hotbar", {})[worldHotbarKey()];
  } catch (problem) {
    kept = null;
  }
  const first = worldHotbarFirst[(game.map || {}).indoor ? "home" : "island"].map(([id, name, w]) => ({ id, name, w }));
  const list = Array.isArray(kept) ? kept.filter((i) => i && typeof i.id === "string") : [];
  for (const i of first) if (list.length < 9 && !list.some((x) => x.id === i.id)) list.push(i);
  return list.slice(0, 9);
}
function worldHotbarRemember(item) {
  if (!item || item.shows || item.maker || item.example || !game.world) return;
  try {
    const all = game.device.getJSON("hotbar", {});
    const list = worldHotbarList().filter((i) => i.id !== item.id);
    list.unshift({ id: item.id, name: item.name, w: item.w });
    all[worldHotbarKey()] = list.slice(0, 9);
    game.device.setJSON("hotbar", all);
  } catch (problem) {
    // (private browsing)
  }
  worldHotbarShow.made = "";
  worldHotbarShow(); // (in Build on a computer: it's showing, so it changes straight away)
}
// ----- A set lent to the hotbar (stage H: the farm's seeds by your field; GARDEN_FARM_PRD.md "The contract: stage
// H"): another feature asks Build to show its own slots in play, `hotbarOf(set | null)` (a request: decision 0006):
// { label, says, items: [{ key, name, model | icon, count, mark, locked, empty, pressed }], use(n) }. The same label and
// items' keys in order: changed in place (focus kept); a new set waits while a finger's on the bar and half a second
// after a tap on it (nothing changes under a finger). In Build mode, or given null: your things -----
let lent = null; // (the set showing, or null)
let lentNext; // (a new set waiting: { set }, or undefined)
const barTouch = { down: false, at: -Infinity }; // (a finger or the pointer on the bar; the last tap on it)
const sameSet = (a, b) => Boolean(a && b && a.label === b.label && a.items.length === b.items.length && a.items.every((x, i) => x.key === b.items[i].key));
function worldHotbarOf(set) {
  clearTimeout(worldHotbarOf.timer);
  if (sameSet(set, lent) || set === lent) {
    lentNext = undefined;
    lent = set;
    return worldHotbarShow();
  }
  // (not showing before or after (Build mode): kept, nothing drawn again)
  if (!lentShowing() && !(set && game.mode !== "build")) {
    lentNext = undefined;
    lent = set || null;
    return;
  }
  // (a finger on the bar: waits, 3 seconds at most)
  const since = lentNext ? lentNext.since : performance.now();
  if ((barTouch.down || performance.now() - barTouch.at < 500) && performance.now() - since < 3000) {
    lentNext = { set, since };
    worldHotbarOf.timer = setTimeout(() => lentNext && worldHotbarOf(lentNext.set), 150);
    return;
  }
  lentNext = undefined;
  lent = set || null;
  worldHotbarShow.made = "";
  worldHotbarShow(true);
}
// (the lent set shows in play only)
const lentShowing = () => Boolean(lent && game.mode !== "build");
// (is the bar on the screen now? (a phone on its side, talking, Build on a phone hide it): the farm puts its seeds down)
function worldHotbarShowing() {
  const bar = document.getElementById("worldHotbar");
  return Boolean(bar && !bar.hidden && getComputedStyle(bar).display !== "none");
}
// (after the bar's slots are made again: the slot that had focus keeps it, by its place; a new set: a quick fade and the
// scroll back to its start)
function hotbarRebuilt(bar, swap, focused) {
  if (swap) {
    bar.scrollLeft = 0;
    bar.classList.remove("swap");
    void bar.offsetWidth; // (the fade again)
    bar.classList.add("swap");
  }
  const back = focused >= 0 && bar.children[Math.min(focused, bar.children.length - 1)];
  if (back) /** @type {HTMLElement} */ (back).focus();
}
const focusedSlot = (bar) => (bar.contains(document.activeElement) ? Array.prototype.indexOf.call(bar.children, document.activeElement) : -1);
// (the bar's line: right after the bar, so what hides the bar hides it too (css/world.css); a polite live region that
// lets taps through)
function worldHotbarSays(bar) {
  let says = document.getElementById("worldHotbarSays");
  if (!says) {
    says = document.createElement("p");
    says.id = "worldHotbarSays";
    says.className = "worldHotbarSays";
    says.setAttribute("role", "status");
    says.setAttribute("aria-live", "polite");
    bar.after(says);
  }
  const words = !bar.hidden && lentShowing() ? lent.says || "" : "";
  if (says.textContent !== words) says.textContent = words;
  says.hidden = !words;
}
// (a lent slot's parts as they are now: its count, pressed, locked, emptied, its name)
function lentSlot(b, item, n) {
  b.classList.toggle("locked", Boolean(item.locked));
  b.classList.toggle("empty", Boolean(item.empty));
  // (pressed only on seeds you can hold: More seeds, Buy seeds and locked ones aren't toggles)
  if (typeof item.pressed === "boolean") b.setAttribute("aria-pressed", String(item.pressed));
  else b.removeAttribute("aria-pressed");
  const name = item.name + " (key " + (n + 1) + ")";
  if (b.getAttribute("aria-label") !== name) (b.setAttribute("aria-label", name), (b.title = name));
  const count = b.querySelector(".worldSlotCount");
  if (count) {
    const t = item.count === null || item.count === undefined ? "" : String(item.count);
    if (count.textContent !== t) count.textContent = t;
    count.hidden = !t;
  }
}
function worldHotbarLent(bar, swap) {
  const made = "lent|" + lent.label + "|" + lent.items.map((i) => i.key).join();
  bar.setAttribute("aria-label", lent.label);
  if (worldHotbarShow.made === made && bar.childElementCount) {
    lent.items.forEach((item, n) => bar.children[n] && lentSlot(/** @type {HTMLElement} */ (bar.children[n]), item, n));
    // (the slot you hold in view: a phone's bar scrolls sideways)
    const on = /** @type {HTMLElement} */ (bar.querySelector('[aria-pressed="true"]'));
    if (on && (on.offsetLeft < bar.scrollLeft || on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = Math.max(0, on.offsetLeft - 6);
    return;
  }
  const focused = focusedSlot(bar);
  worldHotbarShow.made = made;
  bar.textContent = "";
  const shown = game.shown;
  let pictures = game.app.module("render/assets.js")
    .then((a) => a.loadRegistry(game.parts.assetsBase))
    .then((r) => (worldHotbarShow.sizes = Object.fromEntries(r.items.map((i) => [i.id, i.w]))))
    .catch(() => null);
  lent.items.forEach(function (item, n) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldSlot lent";
    b.dataset.item = item.key;
    const key = document.createElement("span");
    key.className = "worldSlotKey";
    key.textContent = String(n + 1);
    const count = document.createElement("span");
    count.className = "worldSlotCount";
    if (item.model) {
      const img = document.createElement("img");
      img.alt = "";
      img.width = 48;
      img.height = 48;
      b.append(img);
      pictures = pictures.then(async function () {
        if (shown !== game.shown) return;
        try {
          const url = await (await import("./build.js")).pictureOf(shown, item.model, worldHotbarSize({ id: item.model, w: 0.5 }));
          if (url) img.src = url;
        } catch (problem) {
          // (no picture: the name and number still show)
        }
      });
    } else b.append(iconElement(item.icon || "ellipsis"));
    if (item.mark) {
      const mark = iconElement(item.mark);
      mark.classList.add("worldSlotMark");
      b.append(mark);
    }
    if (item.locked) {
      const lock = iconElement("lock");
      lock.classList.add("worldSlotLock");
      b.append(lock);
    }
    b.append(count, key);
    lentSlot(b, item, n);
    b.addEventListener("click", () => worldHotbarUse(n));
    bar.appendChild(b);
  });
  hotbarRebuilt(bar, swap, focused);
}
function worldHotbarShow(swap) {
  const bar = document.getElementById("worldHotbar");
  if (!bar) return;
  const visiting = Boolean((Boolean(game.map) && game.session !== "own"));
  bar.hidden = !game.shown || !game.me || (visiting && !game.canBuild); // (in Build too, on a computer: css/world.css)
  if (!bar.dataset.watched) {
    // (a finger or the pointer on the bar: a new lent set waits)
    bar.dataset.watched = "1";
    bar.addEventListener("pointerdown", () => (barTouch.down = true));
    const off = () => ((barTouch.down = false), (barTouch.at = performance.now()));
    for (const name of ["pointerup", "pointercancel", "pointerleave", "click"]) bar.addEventListener(name, off);
    // (let go anywhere (the bar hidden meanwhile): never left waiting)
    for (const name of ["pointerup", "pointercancel"]) window.addEventListener(name, () => barTouch.down && off(), true);
  }
  worldHotbarSays(bar);
  if (bar.hidden) return;
  if (lentShowing()) return worldHotbarLent(bar, swap === true);
  bar.setAttribute("aria-label", "Things to put down");
  const list = worldHotbarList();
  const made = worldHotbarKey() + "|" + list.map((i) => i.id + (game.owned.owns(i.id) ? "" : "!")).join(); // (with each slot's lock: redrawn when one's earned)
  if (worldHotbarShow.made === made && bar.childElementCount) return;
  const focused = focusedSlot(bar);
  worldHotbarShow.made = made;
  bar.textContent = "";
  const shown = game.shown;
  // (each thing's real size, from the models' list: so its little picture fits)
  let pictures = game.app.module("render/assets.js")
    .then((a) => a.loadRegistry(game.parts.assetsBase))
    .then((r) => (worldHotbarShow.sizes = Object.fromEntries(r.items.map((i) => [i.id, i.w]))))
    .catch(() => null);
  list.forEach(function (item, n) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldSlot";
    b.dataset.item = item.id;
    b.title = item.name + " (" + (n + 1) + ")";
    b.setAttribute("aria-label", "Put down: " + item.name + " (key " + (n + 1) + ")");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 48;
    img.height = 48;
    const key = document.createElement("span");
    key.className = "worldSlotKey";
    key.textContent = String(n + 1);
    b.append(img, key);
    const sale = game.owned.item(item.id);
    if (sale && !game.owned.owns(item.id)) b.classList.add("locked");
    if (game.owned.earnedFrom(item.id) && !game.owned.owns(item.id)) {
      b.classList.add("locked", "worldEarnedLocked");
      b.setAttribute("aria-label", "Put down: " + item.name + ", locked: from " + game.owned.earnedFrom(item.id).words + " (key " + (n + 1) + ")");
      const lock = document.createElement("span");
      lock.className = "worldSlotLock";
      lock.append(iconElement("lock")); // (never fading alone: a padlock on it)
      b.append(lock);
    }
    b.addEventListener("click", () => worldHotbarUse(n));
    bar.appendChild(b);
    pictures = pictures.then(async function () {
      if (shown !== game.shown) return;
      try {
        const url = await (await import("./build.js")).pictureOf(shown, item.id, worldHotbarSize(item));
        if (url) img.src = url;
      } catch (problem) {
        // (no picture: the number still shows)
      }
    });
  });
  hotbarRebuilt(bar, swap === true, focused);
}
// (a thing's size: as the models' list has it, like the tray; things made in code: as kept)
const worldHotbarSize = (item) => (worldHotbarShow.sizes && item.id in worldHotbarShow.sizes ? worldHotbarShow.sizes[item.id] : item.w);
// Use slot n: into Build mode with that thing picked (tap where it goes); a lent set's: its own use (only while the bar
// is shown: a phone on its side hides it, and its keys too)
async function worldHotbarUse(n) {
  if (lentShowing()) {
    const bar = document.getElementById("worldHotbar");
    if (!bar || bar.hidden || getComputedStyle(bar).display === "none" || !lent.items[n]) return;
    return lent.use(n);
  }
  const item = worldHotbarList()[n];
  if (!item || !game.shown || ((Boolean(game.map) && game.session !== "own") && !game.canBuild)) return;
  await Promise.race([game.owned.earnedReady, new Promise((r) => setTimeout(r, 4000))]); // (decision 0012: known first)
  const earnedFrom = game.owned.earnedFrom(item.id);
  if (earnedFrom && !game.owned.owns(item.id)) return game.ask(earnedFrom.feature).whereToEarn(item.id);
  if (game.owned.item(item.id) && !game.owned.owns(item.id)) return game.ask("coins").openCoins("shop", item.id);
  if (game.mode !== "build") await worldEnterBuild();
  if (!game.builder) return;
  const w = worldHotbarSize(item);
  game.builder.pickTray({ id: item.id, w, name: item.name });
  worldHotbarRemember(Object.assign({}, item, { w }));
}
// (the keys 1 to 9: listened for once the game is set up)
const worldHotbarKeys = () => document.addEventListener("keydown", function (e) {
  const app = document.getElementById("worldApp");
  if (!app || app.hidden || !game.shown || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!/^Digit[1-9]$/.test(e.code) || document.querySelector("dialog[open]")) return;
  const t = e.target;
  if (t && (/** @type {HTMLElement} */ (t).isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(/** @type {HTMLElement} */ (t).tagName))) return;
  e.preventDefault();
  worldHotbarUse(Number(e.code.slice(5)) - 1);
});

export default {
  name: "build",
  setup(g) {
    game = g;
    worldHotbarKeys();
    // (Coins: the tray's locks; for good, not only while open: you can build even if your avatar couldn't load)
    g.events.on("owned:changed", () => game.builder && worldShowTray.now && worldShowTray(worldShowTray.now));
    g.events.on("owned:changed", () => worldHotbarShow()); // (decision 0012: an earned thing's lock on the hotbar too)
    g.events.on("models:changed", () => game.builder && worldShowTray("models")); // (Model Maker: a model saved or deleted)
  },
  open(g) {
    worldBuildWait(game.ask("together").peopleHere() || []); // (who's building now: read, then heard)
    g.on("people:changed", ({ people }) => worldBuildWait(people)); // (Together: someone else building)
  },
  close() {
    // (a lent set goes with the place: no old use(n) left behind)
    clearTimeout(worldHotbarOf.timer);
    lent = null;
    lentNext = undefined;
    worldHotbarShow.made = "";
  },
  // (what the old screen files and the tests still ask of it: world.js's old names)
  redraw: () => worldBuildRedraw(),
  enter: () => worldEnterBuild(),
  leave: () => worldLeaveBuild(),
  showTray: (cat) => worldShowTray(cat),
  tray: () => worldShowTray.now, // the tray's kind showing now (or none)
  panelSetUp: () => worldBuildPanelSetUp(),
  addGarden: () => worldAddGarden(),
  canGarden: () => worldCanGarden(),
  changed: (s) => worldBuildChanged(s),
  hotbarShow: () => worldHotbarShow(),
  hotbarOf: (set) => worldHotbarOf(set), // (stage H: the farm's seeds by your field)
  hotbarShowing: () => worldHotbarShowing(),
};
