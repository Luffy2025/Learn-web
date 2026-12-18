// Sunrise World's feature: your own models (Model Maker: modelmaker.js, its
// editor and its builder): the list of your models, a model built for the
// 3D view (with its drawings on), opening Model Maker from the tray (a template, or editing
// one). (Sunrise's own names, like Server and the Maker's, are read directly:
// they're the app's, typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)

// ----- Your own models (phase 6: Model Maker, ./modelmaker.js) -----
let worldModelList = null; // (your models: { id, name, parts, thumbnail }, fetched once each time World shows)
let worldVisitModels = null; // (on a friend's island: the models on it)
function worldModels() {
  if (!worldModelList) worldModelList = Server.myModels().catch(() => []);
  return worldModelList;
}
// A model's parts, for view.js (by its id)
async function worldModelData(id) {
  const list = (Boolean(game.map) && game.session !== "own") ? await (worldVisitModels = worldVisitModels || Server.worldModels(game.world.id).catch(() => [])) : await worldModels();
  const m = list.find((x) => x.id === id);
  return m ? m.parts : null;
}
// A model of yours, built for the 3D view: its parts, with its drawings on
// (their pictures from Things); modelmaker.js loaded only when it's needed
async function worldModelBuilt(id) {
  const data = await worldModelData(id);
  if (!data) return null;
  const maker = await import("./modelmaker.js");
  const pictures = new Map();
  for (const d of maker.drawingsIn(data)) {
    const got = await Promise.resolve(game.ask("things").link("d:" + d, "custom." + id)).catch(() => null);
    if (got && got.picture) pictures.set(d, got.picture);
  }
  return { model: maker.buildModel(data, pictures), seat: data.seat };
}
// Model Maker: start from a template (or change one of yours)
async function worldOpenModelMaker(editId) {
  if (!game.shown || document.getElementById("worldModelMaker")) return;
  let maker;
  try {
    maker = await import("./modelmaker.js");
  } catch (problem) {
    return game.app.say("Couldn't open Model Maker: " + friendlyError(problem), false, true);
  }
  const mine = await worldModels();
  let start = editId ? mine.find((m) => m.id === editId) : null;
  if (editId && !start) return tellUser("That model isn't there any more");
  if (!start) {
    const choice = await worldPickTemplate(maker.templates, mine);
    if (!choice) return;
    start = choice.id ? choice : { name: choice.template.name === "Start from nothing" ? "My model" : "My " + choice.template.name.toLowerCase(), parts: choice.template.model };
  }
  const id = start.id || null;
  game.shown.pause(true); // (the island is covered: no need to draw it)
  window.worldModelMakerOpen = maker.openModelMaker(document.getElementById("worldApp"), {
    model: start.parts,
    name: start.name,
    pickDrawing: async function () {
      const ref = await game.ask("things").chooseLink("sunrise.painting");
      return ref && ref.startsWith("d:") ? ref.slice(2) : null;
    },
    picture: (drawing) => game.ask("things").link("d:" + drawing, "custom").then((got) => (got ? got.picture : null)),
    onSave: async function (saved) {
      const newId = await Server.saveModel(id, { name: saved.name, parts: saved.model, thumbnail: saved.thumbnail });
      worldModelList = null;
      await worldModels();
      if (game.shown) await game.shown.forget("custom." + newId);
      game.emit("models:changed", {}); // (Build: its Models tray)
      if (game.builder) {
        // (a new one, or Publish to My World: ready to put on your island with a tap)
        if (!id || saved.publish) {
          game.builder.pickTray({ id: "custom." + newId, w: 1, name: saved.name });
          if (saved.publish) game.app.say("Tap where it goes on your island.");
        }
      }
    },
    onDelete: id
      ? async function () {
          const placed = game.shown ? game.shown.entries.filter((e) => e.a === "custom." + id) : [];
          const words = placed.length ? "It's on your island " + (placed.length === 1 ? "once" : placed.length + " times") + ": it goes from there too." : "It isn't on your island.";
          if (!(await askYesNo("Delete " + start.name + "?", { words, yes: "Delete", danger: true }))) return false;
          try {
            await Server.deleteModel(id);
          } catch (problem) {
            await tellUser("Couldn't delete it", { words: friendlyError(problem) });
            return false;
          }
          for (const e of placed) game.shown.remove(e);
          if (placed.length) {
            game.shown.finishChange();
            game.save.soon();
          }
          worldModelList = null;
          game.emit("models:changed", {}); // (Build: its Models tray)
          return true;
        }
      : null,
    onClose: function () {
      window.worldModelMakerOpen = null;
      if (game.shown) game.shown.pause(false);
    },
  });
}
// The first question: which template (or one of yours to change)
function worldPickTemplate(templates, mine) {
  return new Promise(function (finish) {
    let answer = null;
    const dialog = document.createElement("dialog");
    dialog.id = "worldTemplateDialog";
    const h = document.createElement("h3");
    h.textContent = "Model Maker";
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = "Make your own 3D thing out of parts. Start with one of these, then change it as much as you like.";
    const grid = document.createElement("div");
    grid.className = "worldLinks";
    const icons = { chair: "armchair", table: "layout-dashboard", lamp: "sun", sign: "flag", empty: "plus" };
    for (const t of templates) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "worldLink";
      b.dataset.template = t.id;
      const pic = document.createElement("span");
      pic.className = "worldLinkBadge worldTemplateIcon";
      pic.appendChild(iconElement(icons[t.id] || "box"));
      const words = document.createElement("span");
      words.textContent = t.name;
      b.append(pic, words);
      b.addEventListener("click", () => ((answer = { template: t }), dialog.close()));
      grid.appendChild(b);
    }
    dialog.append(h, p, grid);
    if (mine.length) {
      const h2 = document.createElement("h4");
      h2.textContent = "Or change one of yours";
      const yours = document.createElement("div");
      yours.className = "worldLinks";
      for (const m of mine) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "worldLink";
        b.dataset.model = m.id;
        const img = document.createElement("img");
        img.alt = "";
        if (m.thumbnail) img.src = m.thumbnail;
        const words = document.createElement("span");
        words.textContent = m.name;
        b.append(img, words);
        b.addEventListener("click", () => ((answer = m), dialog.close()));
        yours.appendChild(b);
      }
      dialog.append(h2, yours);
    }
    const close = document.createElement("div");
    close.className = "askButtons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => dialog.close());
    close.appendChild(cancel);
    dialog.append(close);
    dialog.addEventListener("close", () => (dialog.remove(), finish(answer)));
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}


export default {
  name: "model-maker",
  setup(g) {
    game = g;
  },
  // (what the old screen files still ask of it: world-things.js's old names)
  reset: () => ((worldModelList = null), (worldVisitModels = null)), // (your models: fetched again, each time World shows)
  models: () => worldModels(),
  modelData: (id) => worldModelData(id),
  modelBuilt: (id) => worldModelBuilt(id),
  openModelMaker: (editId) => worldOpenModelMaker(editId),
};
