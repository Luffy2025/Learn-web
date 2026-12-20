// Sunrise World's feature: the previews, for the product owner's review: the
// Nature preview, the new island preview (an island from the island maker,
// land/island.js: Another island, ⋮ → Island report: its seed, numbers, checks
// and maps) and the new Explore world's preview (land/explore.js, its report).
// Nothing in them is saved. Their maps: maps/nature-preview.js,
// island-preview.js, explore-preview.js. (Sunrise's own names, like
// currentUser, are read directly: the app's, typed in js/types/globals.d.ts.)

let game = null; // (the game: set up once)

// ----- The new island preview (docs/SUNRISE_MY_LAND_GENERATION_RULES.md) -----
// An island from the island maker (js/world/island.js), to walk round and
// check before it's what new people get: like the nature preview, nothing is
// saved. ⋮ → Island report: its seed, its numbers, its checks, and its maps
// (height, slope, water, woods, plants, what's kept free); Another island
// makes the next one.

function worldIsleSeed() {
  try {
    const kept = Number(game.device.get("isleTrySeed"));
    if (kept > 0) return kept >>> 0;
  } catch (problem) {
    // (private browsing)
  }
  return worldNewIsleSeed();
}
const worldNewIsleSeed = () => (Math.floor(Math.random() * 4294967295) + 1) >>> 0;
async function worldGoIsleTry(seed, template) {
  if (game.opening || !currentUser || !game.world) return;
  // (the preview: a world of its own, the nature preview's way: just you, nothing saved; maps/island-preview.js)
  await game.go("islandPreview", Object.assign({}, previewTarget("islandPreview", template, seed).options, { say: template === "lantern" ? "Off to Lantern Cove…" : "Making a new island…" }));
}
// How a preview is entered (maps.enter's options), by its map id: by its menu item and by a development link
// (js/world/world.js openWorldLink); or null
function previewTarget(id, template, seed) {
  if (id === "islandPreview") {
    const s = (seed || worldIsleSeed()) >>> 0;
    try {
      game.device.set("isleTrySeed", String(s));
    } catch (problem) {
      // (private browsing)
    }
    return { id, options: { world: game.maps.get(id).world(template || undefined), session: "preview", canBuild: true, options: { seed: s, template: template || "meadow" } } };
  }
  if (id === "explorePreview") return { id, options: { world: game.maps.get(id).world(), session: "preview", canBuild: false } };
  if (id === "naturePreview") return { id, options: { world: game.maps.get(id).world(), session: "preview", canBuild: true } };
  return null;
}
// (the island maker's plan for the land shown now (or the new Explore world's layout), or null: land made the old way;
// in your home: your island's)
const worldIslePlan = () => {
  const land = game.shown && game.shown.land ? game.shown.land : (game.map || {}).indoor && game ? game.maps.keptLand("myLand") : null;
  return (land && land.isle) || null;
};

// ----- The new Explore world's preview (docs/design/EXPLORE_WORLD_PRD.md): the product owner's map, 4 × 3 km;
// like the big world (look only, nothing saved), just you -----
async function worldGoExploreTry() {
  if (game.opening || !currentUser || !game.world) return;
  await game.go("explorePreview", Object.assign({}, previewTarget("explorePreview").options, { say: "Off to the new Explore world…" }));
}

// ----- The island report -----
async function worldIsleReport() {
  const plan = worldIslePlan();
  if (!plan) return;
  if (plan.template === "explore") return worldExploreReport(plan);
  const maker = await game.app.module("land/island.js");
  let dialog = document.getElementById("worldIsleDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldIsleDialog";
  const x = document.createElement("button");
  x.type = "button";
  x.className = "dialogX";
  x.title = "Close";
  x.setAttribute("aria-label", "Close");
  x.appendChild(iconElement("x"));
  x.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  const h = document.createElement("h3");
  h.textContent = "Island report";
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  const rules = maker.ISLAND_RULES.templates[plan.template];
  about.textContent =
    rules.name + " island, maker version " + plan.version + " · seed " + plan.seed +
    (plan.fallback ? " · this seed failed its checks, so this is the known good island" : plan.attempt > 0 ? " · made on try " + (plan.attempt + 1) + " (the first tries failed a check)" : "");
  // (the checks: ✓ or ✕, with the number and what it should be)
  const pc = (v) => Math.round(v * 100) + "%";
  const deg = (v) => Math.round((Math.atan(v) * 180) / Math.PI) + "°";
  const show = {
    land: (v, w) => pc(v) + " (" + pc(w[0]) + " to " + pc(w[1]) + ")",
    buildable: (v, w) => pc(v) + " of the land (at least " + pc(w[0]) + ")",
    woods: (v, w) => pc(v) + " of the land (" + pc(w[0]) + " to " + pc(w[1]) + ")",
    steep: (v, w) => pc(v) + " of the land (at most " + pc(w[1]) + ")",
    relief: (v, w) => v.toFixed(1) + " m (" + w[0] + " to " + w[1] + " m)",
    clearings: (v) => String(v),
    home: () => "level",
    spawn: (v) => deg(v),
    access: (v) => pc(v) + " of the land you can walk on",
    paths: (v, w) => "steepest " + deg(v) + " (at most " + deg(w[1]) + ")",
    water: () => "",
    edges: () => "",
    plants: (v) => (v ? v + " wrong" : "all fine"),
    owned: () => "",
    same: () => "",
  };
  const list = document.createElement("ul");
  list.className = "worldIsleChecks";
  for (const c of plan.report.checks) {
    const li = document.createElement("li");
    li.className = c.ok ? "ok" : "bad";
    li.appendChild(iconElement(c.ok ? "circle-check" : "circle-x"));
    const words = document.createElement("span");
    const value = show[c.id] ? show[c.id](c.value, c.want) : "";
    words.textContent = c.label + (value ? ": " + value : "") + (c.ok ? "" : " (failed)");
    li.appendChild(words);
    list.appendChild(li);
  }
  const n = plan.report.numbers;
  const counts = document.createElement("p");
  counts.className = "makerAddAbout";
  counts.textContent =
    n.hills + " hills · " + (n.pond ? "a pond " + n.pond + " m across" : "no pond") + " · " + n.paths + " paths · " +
    n.trees + " trees · " + n.bushes + " bushes · " + n.flowers + " flower clumps (in small patches) · " + n.rocks + " rocks · " + n.other + " ferns, logs, reeds and lilies";
  // (the maps: one at a time)
  const canvas = document.createElement("canvas");
  canvas.className = "worldIsleMap noSheetPull";
  canvas.width = plan.map.size;
  canvas.height = plan.map.size;
  canvas.setAttribute("role", "img");
  const draw = function (layer) {
    const picture = maker.islandLayer(plan, layer);
    const ctx = canvas.getContext("2d");
    ctx.putImageData(new ImageData(picture.pixels, picture.size, picture.size), 0, 0);
    // (your house: a dot in its square's middle)
    ctx.fillStyle = "#3b2a26";
    ctx.fillRect(16 - plan.map.x0 - 1, 16 - plan.map.x0 - 1, 3, 3);
    canvas.setAttribute("aria-label", "Map of the island: " + layer);
    for (const b of layers.querySelectorAll("button")) {
      b.classList.toggle("on", b.dataset.layer === layer);
      b.setAttribute("aria-pressed", String(b.dataset.layer === layer));
    }
  };
  const layers = document.createElement("div");
  layers.className = "worldIsleLayers";
  layers.setAttribute("role", "group");
  layers.setAttribute("aria-label", "Map layer");
  for (const [name, words] of maker.ISLAND_LAYERS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.layer = name;
    b.textContent = words;
    b.addEventListener("click", () => draw(name));
    layers.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  const again = document.createElement("button");
  again.type = "button";
  again.className = "primary";
  again.textContent = "Another island";
  again.prepend(iconElement("shuffle"));
  again.addEventListener("click", function () {
    /** @type {HTMLDialogElement} */ (dialog).close();
    worldGoIsleTry(worldNewIsleSeed());
  });
  buttons.append(close, again);
  dialog.append(x, h, about, list, counts, canvas, layers, buttons);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  draw("ground");
  /** @type {HTMLDialogElement} */ (dialog).showModal();
}

// (the new Explore world's report: its checks (made on a 4 m grid the first time: a second or two) and maps)
async function worldExploreReport(world) {
  const explore = await game.app.module("land/explore.js");
  game.app.say("Checking the world…", true);
  await new Promise((done) => setTimeout(done, 30));
  const report = world.check();
  game.app.say("", false);
  let dialog = document.getElementById("worldIsleDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldIsleDialog";
  const x = document.createElement("button");
  x.type = "button";
  x.className = "dialogX";
  x.title = "Close";
  x.setAttribute("aria-label", "Close");
  x.appendChild(iconElement("x"));
  x.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  const h = document.createElement("h3");
  h.textContent = "Explore world report";
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "The product owner's map, version " + world.version + " · 4096 × 3072 m · " + report.numbers.houses + " houses in the village · " + report.numbers.roads + " roads · " + report.numbers.rivers + " rivers";
  const list = document.createElement("ul");
  list.className = "worldIsleChecks";
  for (const c of report.checks) {
    const li = document.createElement("li");
    li.className = c.ok ? "ok" : "bad";
    li.appendChild(iconElement(c.ok ? "circle-check" : "circle-x"));
    const words = document.createElement("span");
    words.textContent = c.label + (c.text ? ": " + c.text : "") + (c.ok ? "" : " (failed)");
    li.appendChild(words);
    list.appendChild(li);
  }
  const canvas = document.createElement("canvas");
  canvas.className = "worldIsleMap worldIsleWide noSheetPull";
  canvas.setAttribute("role", "img");
  const layers = document.createElement("div");
  layers.className = "worldIsleLayers";
  layers.setAttribute("role", "group");
  layers.setAttribute("aria-label", "Map layer");
  const draw = function (layer) {
    const picture = explore.exploreLayer(world, layer);
    canvas.width = picture.w;
    canvas.height = picture.h;
    canvas.getContext("2d").putImageData(new ImageData(picture.pixels, picture.w, picture.h), 0, 0);
    canvas.setAttribute("aria-label", "Map of the Explore world: " + layer);
    for (const b of layers.querySelectorAll("button")) {
      b.classList.toggle("on", b.dataset.layer === layer);
      b.setAttribute("aria-pressed", String(b.dataset.layer === layer));
    }
  };
  for (const [name, words] of explore.EXPLORE_LAYERS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.layer = name;
    b.textContent = words;
    b.addEventListener("click", () => draw(name));
    layers.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  buttons.append(close);
  dialog.append(x, h, about, list, canvas, layers, buttons);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  draw("ground");
  /** @type {HTMLDialogElement} */ (dialog).showModal();
}

// ----- The Nature preview (docs/SUNRISE_NATURE_ART.md, section 17): a little place
// laid out by hand, to walk round and try things in (Build works; nothing is
// saved, it's the same fresh place each time; in My Land's own look, B) -----
function worldGoBench() {
  if (!currentUser || !game.world) return;
  return game.go("naturePreview", Object.assign({}, previewTarget("naturePreview").options, { say: "Off to the nature preview…" }));
}

const inPreview = (g, id) => Boolean(g.map && g.map.id === id);
const indoor = (g) => Boolean(g.map && g.map.indoor);

export default {
  name: "previews",
  // (a development link: how a preview is entered; js/world/world.js openWorldLink)
  target: (id, template, seed) => previewTarget(id, template, seed),
  setup(g) {
    game = g;
    const menu = (order, icon, label, when, run) => g.ui.menuItem({ order, icon, label, when, run });
    menu(20, "flower", "Nature preview (try the new look)", (x) => !((x.map && x.map.preview) || indoor(x)), worldGoBench);
    // (not in the Explore world everyone visits: there it's for the previews; elsewhere as before)
    menu(40, "layers", "Island report (checks and maps)", (x) => !inPreview(x, "bigWorld") && Boolean(worldIslePlan()), worldIsleReport);
    menu(50, "shuffle", "Another island", (x) => !inPreview(x, "bigWorld") && Boolean(worldIslePlan()), () => worldGoIsleTry(worldNewIsleSeed()));
    menu(60, "map", "New island preview (for review)", (x) => !(inPreview(x, "islandPreview") || indoor(x)), () => worldGoIsleTry());
    // (the preset starter island, laid out by hand: docs/design/lantern-cove/README.md)
    menu(65, "map", "Lantern Cove preview (for review)", (x) => !indoor(x) && !(inPreview(x, "islandPreview") && x.mapOptions && x.mapOptions.template === "lantern"), () => worldGoIsleTry(1, "lantern"));
    menu(70, "map", "New Explore world preview (for review)", (x) => !(inPreview(x, "explorePreview") || indoor(x)), worldGoExploreTry);
  },
  // (what the tests ask of it)
  islePlan: () => worldIslePlan(),
};
