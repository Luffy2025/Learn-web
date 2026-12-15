// Sunrise World: your Sunrise things on your island, your own models, and rules.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Your Sunrise things on your island (phase 5: js/world/linked.js) -----
// A painting shows one of your drawings, a sign a sticker or words, a
// trophy a badge, an arcade machine a game, a TV an animation. The island
// keeps only which one (a "ref"); the pictures are fetched here.
let worldUseNow = null; // (the arcade machine you're next to)
let worldLinkData = null; // (your drawings, games, stickers, badges: fetched once each time World shows)
const worldLinkedItem = (id) => (id && worldParts && worldParts.view ? worldParts.view.madeItems.find((i) => i.id === id && i.shows) : null) || null;
function worldLinks() {
  if (!worldLinkData && worldNow && worldNow.visiting) {
    // (a friend's island: only what's on it, from the server)
    const id = worldNow.id;
    const quiet = (p) => Promise.resolve(p).catch(() => []);
    worldLinkData = Promise.all([quiet(Server.worldPictures(id)), quiet(Server.worldStickers(id)), quiet(Server.worldBadges(id)), quiet(Server.friendGames())]).then(([drawings, stickers, badges, friends]) => ({ drawings, games: [], friends, stickers, badges, visiting: id }));
  }
  if (!worldLinkData)
    worldLinkData = (async function () {
      const quiet = (p) => p.catch(() => []);
      const [drawings, games, friends, stickers, fun] = await Promise.all([
        quiet(Server.listDrawings()),
        quiet(Server.listCreations()),
        quiet(Server.friendGames()),
        quiet(Server.myStickers()),
        quiet(Server.myFunStats()),
      ]);
      const me = currentUser && currentUser.id;
      return {
        drawings: (drawings || []).filter((d) => d.owner === me && !d.deleted_at),
        games: games || [],
        friends: (friends || []).filter((g) => g.owner !== me),
        stickers: stickers || [],
        badges: (((fun || [])[0] || {}).badges || []).map((b) => b.badge),
      };
    })();
  return worldLinkData;
}
function worldLoadImage(src) {
  return new Promise(function (done, fail) {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = src;
  });
}
// A badge as a picture: its colour, its icon, its name
async function worldBadgePicture(id) {
  const badge = typeof badgeList !== "undefined" ? badgeList.find((b) => b.id === id) : null;
  if (!badge) return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const p = c.getContext("2d");
  p.fillStyle = "#fff8e1";
  p.fillRect(0, 0, 256, 256);
  p.fillStyle = badge.colour;
  p.beginPath();
  p.arc(128, 104, 74, 0, Math.PI * 2);
  p.fill();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[badge.icon] || "") + "</svg>";
  try {
    p.drawImage(await worldLoadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)), 80, 56, 96, 96);
  } catch (problem) {
    // (just the colour)
  }
  p.fillStyle = "#3b2a26";
  p.font = "700 26px system-ui, sans-serif";
  p.textAlign = "center";
  p.fillText(badge.name, 128, 222, 236);
  return c;
}
// Words on a sign: as big as they fit
function worldWordsPicture(words) {
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 260;
  const p = c.getContext("2d");
  p.fillStyle = "#e9c48f";
  p.fillRect(0, 0, c.width, c.height);
  p.fillStyle = "#4a2f1d";
  p.textAlign = "center";
  p.textBaseline = "middle";
  let size = 90;
  p.font = "800 " + size + "px system-ui, sans-serif";
  while (size > 24 && p.measureText(words).width > c.width - 40) {
    size -= 4;
    p.font = "800 " + size + "px system-ui, sans-serif";
  }
  p.fillText(words, c.width / 2, c.height / 2, c.width - 30);
  return c;
}
// An animation's frames (a drawing with frames: animate.js), as pictures
async function worldAnimation(id) {
  const row = worldNow && worldNow.visiting ? { state: await Server.worldDrawing(worldNow.id, id) } : await Server.getDrawing(id);
  if (!row || row.deleted_at || !row.state) return null;
  const s = row.state || {};
  const frames = Array.isArray(s.frames) ? s.frames.slice(0, 24) : null;
  if (!frames || frames.length < 2) return null;
  const layers = (Array.isArray(s.layers) ? s.layers : []).filter((l) => l && !l.hidden);
  const paper = !s.paper || s.paper === "white" || s.paper === "transparent" ? "#ffffff" : s.paper;
  const out = [];
  for (const frame of frames) {
    const sources = layers.map((l) => (frame ? frame[l.id] : l.image)).filter((src) => typeof src === "string" && src.startsWith("data:image/"));
    const images = await Promise.all(sources.map((src) => worldLoadImage(src).catch(() => null)));
    const first = images.find(Boolean);
    const w = first ? first.width : 320;
    const h = first ? first.height : 240;
    const k = Math.min(1, 320 / w);
    const c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    const p = c.getContext("2d");
    p.fillStyle = paper;
    p.fillRect(0, 0, c.width, c.height);
    for (const img of images) if (img) p.drawImage(img, 0, 0, c.width, c.height);
    out.push(c);
  }
  return { frames: out, fps: Math.max(1, Math.min(24, Number(s.fps) || 8)) };
}
// What a thing shows (view.js asks): { picture, background } or { frames, fps }, or null (gone: blank)
async function worldLink(ref, id) {
  const data = await worldLinks();
  const [kind, key] = [ref.slice(0, 2), ref.slice(2)];
  if (ref === "me") {
    const me = await Server.myProfile().catch(() => null);
    return me && me.avatar ? { picture: await worldLoadImage(me.avatar) } : null;
  }
  if (kind === "d:") {
    const d = data.drawings.find((x) => x.id === key);
    if (!d) return null; // (deleted, or not yours: a blank frame)
    if (id === "sunrise.tv") {
      const moving = await worldAnimation(key).catch(() => null);
      if (moving) return moving;
    }
    return d.thumbnail ? { picture: await worldLoadImage(d.thumbnail) } : null;
  }
  if (kind === "g:" && data.visiting) {
    const g = await Server.worldGame(data.visiting, key).catch(() => null);
    return g && g.thumbnail ? { picture: await worldLoadImage(g.thumbnail), background: "#1b1b2a" } : null;
  }
  if (kind === "g:" || kind === "f:") {
    const g = kind === "g:" ? data.games.find((x) => x.id === key) : data.friends.find((x) => x.game === key);
    return g && g.thumbnail ? { picture: await worldLoadImage(g.thumbnail), background: "#1b1b2a" } : null;
  }
  if (kind === "s:") {
    const s = data.stickers.find((x) => String(x.id) === key);
    return s ? { picture: await worldLoadImage(s.picture), background: "#e9c48f" } : null;
  }
  if (kind === "w:") return { picture: worldWordsPicture(key) };
  if (kind === "b:") {
    if (!data.badges.includes(key)) return null;
    const c = await worldBadgePicture(key);
    return c ? { picture: c } : null;
  }
  return null;
}
// Which drawing (game, sticker, badge…) should it show? A window to pick one.
// Gives back its ref, or null.
async function worldChooseLink(id, current) {
  const item = worldLinkedItem(id);
  if (!item) return null;
  const data = await worldLinks();
  return new Promise(function (finish) {
    let answer = null;
    let dialog = document.getElementById("worldLinkDialog");
    if (dialog) dialog.remove();
    dialog = document.createElement("dialog");
    dialog.id = "worldLinkDialog";
    const h = document.createElement("h3");
    h.textContent = item.name + ": " + { drawing: "which drawing?", photo: "which picture?", sign: "a sticker, or words?", badge: "which badge?", game: "which game?", animation: "which animation?" }[item.shows];
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = item.about;
    const grid = document.createElement("div");
    grid.className = "worldLinks";
    const choice = function (ref, title, picture) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "worldLink";
      b.dataset.ref = ref;
      b.setAttribute("aria-pressed", String(ref === current));
      if (picture instanceof HTMLElement) b.appendChild(picture);
      else {
        const img = document.createElement("img");
        img.alt = "";
        if (picture) img.src = picture;
        b.appendChild(img);
      }
      const words = document.createElement("span");
      words.textContent = title;
      b.appendChild(words);
      b.addEventListener("click", function () {
        answer = ref;
        dialog.close();
      });
      grid.appendChild(b);
    };
    const none = function (words) {
      const n = document.createElement("p");
      n.className = "makerAddAbout";
      n.textContent = words;
      grid.appendChild(n);
    };
    if (item.shows === "photo" && currentUser) choice("me", "Your profile picture", null);
    if (["drawing", "photo", "animation"].includes(item.shows)) {
      for (const d of data.drawings) choice("d:" + d.id, d.title || "Untitled drawing", d.thumbnail);
      if (!data.drawings.length) none("You haven't saved any drawings yet. Draw one first (the Draw app), then put it here.");
      if (item.shows === "animation") p.textContent += " Drawings with frames play; others stay still.";
    }
    if (item.shows === "game") {
      for (const g of data.games) choice("g:" + g.id, g.title || "My game", g.thumbnail);
      for (const g of data.friends) choice("f:" + g.game, g.title + " (" + nameOf(g.owner) + ")", g.thumbnail);
      if (!data.games.length && !data.friends.length) none("No games yet. Make one in Games → Make your own game (or a friend can share one with you).");
    }
    if (item.shows === "sign") {
      const words = document.createElement("button");
      words.type = "button";
      words.className = "worldLink worldLinkWords";
      words.append(iconElement("type"), document.createTextNode(" Words…"));
      words.addEventListener("click", async function () {
        const typed = await askText("What should the sign say?", { placeholder: "Welcome!", most: 24, yes: "Put it up" });
        if (!typed) return;
        answer = "w:" + typed.slice(0, 24);
        dialog.close();
      });
      grid.appendChild(words);
      for (const s of data.stickers) choice("s:" + s.id, "Sticker", s.picture);
      if (!data.stickers.length) none("(Stickers you make in the Draw app show here too.)");
    }
    if (item.shows === "badge") {
      for (const b of data.badges) {
        const badge = typeof badgeList !== "undefined" ? badgeList.find((x) => x.id === b) : null;
        if (!badge) continue;
        const dot = document.createElement("span");
        dot.className = "worldLinkBadge";
        dot.style.setProperty("--swatch", badge.colour);
        dot.appendChild(iconElement(badge.icon));
        choice("b:" + b, badge.name, dot);
      }
      if (!data.badges.length) none("No badges yet. Earn one by drawing (the Draw app shows how), then put its trophy here.");
    }
    const close = document.createElement("div");
    close.className = "askButtons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => dialog.close());
    close.appendChild(cancel);
    dialog.append(h, p, grid, close);
    dialog.addEventListener("close", function () {
      dialog.remove();
      finish(answer);
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}
// Change what the picked thing shows
async function worldChangeLink() {
  if (!worldBuilder) return;
  const e = worldBuilder.selected();
  if (!e || !worldLinkedItem(e.a)) return;
  const ref = await worldChooseLink(e.a, e.ref);
  if (ref && worldBuilder && worldBuilder.selected() === e) worldBuilder.setRef(e, ref);
}
// Play the game in an arcade machine (Maker's player), then back to your island
async function worldPlayArcade(use) {
  if (!use || !use.ref) return tellUser("This arcade machine has no game yet", { words: "Pick one in Build: tap the machine, then Change." });
  const [kind, id] = [use.ref.slice(0, 2), use.ref.slice(2)];
  let row = null;
  try {
    if (kind === "g:" && worldNow.visiting) row = await Server.worldGame(worldNow.id, id);
    else row = kind === "g:" ? await Server.getDrawing(id) : kind === "f:" ? await Server.sharedGame(id) : null;
  } catch (problem) {
    return tellUser("Couldn't start the game", { words: friendlyError(problem) });
  }
  if (!row || row.deleted_at) return tellUser("That game isn't there any more", { words: "Pick another one in Build: tap the machine, then Change." });
  if (typeof makerPlay !== "function") return;
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  if (worldWalk) worldWalk.pause(true);
  makerAfterPlay = function () {
    showScreen("world");
    if (worldWalk) worldWalk.pause(false);
  };
  makerBuild();
  showScreen("maker");
  await makerPlay(false, { title: row.title || "Game", state: makerCleanState(row.state, pictures), pictures });
  if (kind === "f:") Server.playedGame(id).catch(function () {}); // (a friend's game: it counts for quests)
}

// ----- Your own models (phase 6: Model Maker, js/world/modelmaker.js) -----
let worldModelList = null; // (your models: { id, name, parts, thumbnail }, fetched once each time World shows)
let worldVisitModels = null; // (on a friend's island: the models on it)
function worldModels() {
  if (!worldModelList) worldModelList = Server.myModels().catch(() => []);
  return worldModelList;
}
// A model's parts, for view.js (by its id)
async function worldModelData(id) {
  const list = worldNow && worldNow.visiting ? await (worldVisitModels = worldVisitModels || Server.worldModels(worldNow.id).catch(() => [])) : await worldModels();
  const m = list.find((x) => x.id === id);
  return m ? m.parts : null;
}
// Model Maker: start from a template (or change one of yours)
async function worldOpenModelMaker(editId) {
  if (!worldShown || document.getElementById("worldModelMaker")) return;
  let maker;
  try {
    maker = await worldModule("modelmaker.js");
  } catch (problem) {
    return worldSays("Couldn't open Model Maker: " + friendlyError(problem), false, true);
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
  worldShown.pause(true); // (the island is covered: no need to draw it)
  window.worldModelMakerOpen = maker.openModelMaker(document.getElementById("worldApp"), {
    model: start.parts,
    name: start.name,
    pickDrawing: async function () {
      const ref = await worldChooseLink("sunrise.painting");
      return ref && ref.startsWith("d:") ? ref.slice(2) : null;
    },
    picture: (drawing) => worldLink("d:" + drawing, "custom").then((got) => (got ? got.picture : null)),
    onSave: async function (saved) {
      const newId = await Server.saveModel(id, { name: saved.name, parts: saved.model, thumbnail: saved.thumbnail });
      worldModelList = null;
      await worldModels();
      if (worldShown) await worldShown.forget("custom." + newId);
      if (worldBuilder) {
        await worldShowTray("models");
        // (a new one, or Publish to My World: ready to put on your island with a tap)
        if (!id || saved.publish) {
          worldBuilder.pickTray({ id: "custom." + newId, w: 1, name: saved.name });
          if (saved.publish) worldSays("Tap where it goes on your island.");
        }
      }
    },
    onDelete: id
      ? async function () {
          const placed = worldShown ? worldShown.entries.filter((e) => e.a === "custom." + id) : [];
          const words = placed.length ? "It's on your island " + (placed.length === 1 ? "once" : placed.length + " times") + ": it goes from there too." : "It isn't on your island.";
          if (!(await askYesNo("Delete " + start.name + "?", { words, yes: "Delete", danger: true }))) return false;
          try {
            await Server.deleteModel(id);
          } catch (problem) {
            await tellUser("Couldn't delete it", { words: friendlyError(problem) });
            return false;
          }
          for (const e of placed) worldShown.remove(e);
          if (placed.length) {
            worldShown.finishChange();
            worldSaveSoon();
          }
          worldModelList = null;
          if (worldBuilder) worldShowTray("models");
          return true;
        }
      : null,
    onClose: function () {
      window.worldModelMakerOpen = null;
      if (worldShown) worldShown.pause(false);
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

// ----- Rules: things that do things (phase 7: js/world/adventure.js) -----
// World's own blocks, in Maker's block editor (set "world": never in a
// Maker game). Kinds reuse Maker's colours.
const worldRuleKinds = [
  ["when", "When", "zap"],
  ["looks", "Talk", "message-circle"],
  ["move", "Do", "sparkles"],
  ["points", "Notes", "bookmark"],
  ["control", "Control", "rotate-cw"],
  ["checks", "Checks", "circle-help"],
];
const worldVerbs = [
  ["talk", "talk to"],
  ["open", "open"],
  ["use", "use"],
  ["read", "read"],
  ["push", "push"],
];
const worldSoundNames = ["chime", "magic", "door", "win", "oops"].map((s) => [s, s]);
const worldRuleBlocks = [
  { type: "w_use", kind: "when", shape: "hat", words: "when you {verb} this", f: { verb: { choose: worldVerbs, value: "talk" } } },
  { type: "w_near", kind: "when", shape: "hat", words: "when you come near this" },
  { type: "w_start", kind: "when", shape: "hat", words: "when the island opens" },
  { type: "w_receive", kind: "when", shape: "hat", words: "when this gets the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_every", kind: "when", shape: "hat", words: "every {s} seconds", f: { s: { number: [0.5, 600], value: 5 } } },
  { type: "w_say", kind: "looks", words: "say {text}", f: { text: { text: 120, value: "Hello!" } } },
  { type: "w_ask", kind: "looks", words: "ask {text} answers {a} or {b}", f: { text: { text: 80, value: "Do you want to help?" }, a: { text: 20, value: "Yes" }, b: { text: 20, value: "No" } } },
  { type: "w_quest", kind: "looks", words: "start a quest: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_done", kind: "looks", words: "quest done: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_banner", kind: "looks", words: "show {text} big", f: { text: { text: 40, value: "Well done!" } } },
  { type: "w_open", kind: "move", words: "open this" },
  { type: "w_close", kind: "move", words: "close this" },
  { type: "w_light", kind: "move", words: "turn the light {how}", f: { how: { choose: [["on", "on"], ["off", "off"], ["switch", "on or off"]], value: "on" } } },
  { type: "w_hide", kind: "move", words: "hide this" },
  { type: "w_show", kind: "move", words: "show this" },
  { type: "w_spin", kind: "move", words: "spin round" },
  { type: "w_hop", kind: "move", words: "hop" },
  { type: "w_take", kind: "move", words: "take me to {thing}", f: { thing: { choose: "worldThings", value: "" } } },
  { type: "w_sound", kind: "move", words: "play sound {name}", f: { name: { choose: worldSoundNames, value: "chime" } } },
  { type: "w_set", kind: "points", words: "set note {box} to {n}", f: { box: { text: 20, value: "key" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_add", kind: "points", words: "add {n} to note {box}", f: { n: { number: [-9999, 9999], value: 1 }, box: { text: 20, value: "stars" } } },
  { type: "w_wait", kind: "control", words: "wait {s} seconds", f: { s: { number: [0, 60], value: 1 } } },
  { type: "w_send", kind: "control", words: "send the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_if", kind: "control", shape: "c", words: "if {cond}" },
  { type: "w_ifelse", kind: "control", shape: "c2", words: "if {cond}", words2: "else" },
  { type: "w_repeat", kind: "control", shape: "c", words: "repeat {n} times", f: { n: { number: [1, 50], value: 3 } } },
  { type: "w_compare", kind: "checks", shape: "check", words: "note {box} {op} {n}", f: { box: { text: 20, value: "key" }, op: { choose: [["=", "is"], [">", "is more than"], ["<", "is less than"]], value: "=" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_answer", kind: "checks", shape: "check", words: "the answer was {text}", f: { text: { text: 20, value: "Yes" } } },
  { type: "w_isopen", kind: "checks", shape: "check", words: "{thing} is open", f: { thing: { choose: "worldThings", value: "this" } } },
];
if (typeof makerBlockList !== "undefined" && !makerBlockInfo.w_use)
  for (const b of worldRuleBlocks) {
    const info = Object.assign({ set: "world", shape: "step" }, b);
    makerBlockList.push(info);
    makerBlockInfo[b.type] = info;
  }

let worldAdventure = null;
async function worldStartAdventure() {
  worldStopAdventure();
  if (!worldShown || !worldWalk || worldMode === "build") return;
  let adventure;
  try {
    adventure = await worldModule("adventure.js");
  } catch (problem) {
    return;
  }
  const shown = worldShown;
  if (!shown || shown !== worldShown || worldMode === "build" || worldAdventure) return;
  worldAdventure = adventure.startAdventure(shown, {
    walk: worldWalk,
    clean: (b) => (typeof makerCleanStacks === "function" ? makerCleanStacks(b, "world") : []),
    say: (name, words) => worldTalk(name, words, [["Next", true]]),
    ask: (name, words, answers) => worldTalk(name, words, answers.length ? answers.map((a) => [a, a]) : [["OK", ""]]),
    banner: worldBanner,
    quests: worldShowQuests,
    sound: worldSound,
    face: function (actor) {
      if (!worldWalk) return;
      const me = worldWalk.spot();
      actor.face(me.x, me.z);
    },
    problem: (name, problem) => worldSays((name ? name + ": " : "") + (problem && problem.message ? problem.message : "its rules stopped"), false, true),
    cancel: () => worldTalkClose(null),
  });
  // (each picture: who you're near, the timers)
  if (!shown.adventureTick) {
    shown.adventureTick = true;
    shown.view.onTick(function (t, dt) {
      if (worldAdventure && worldShown === shown && worldWalk && worldMode === "play") worldAdventure.tick(dt || 0, worldWalk.spot());
    });
  }
}
function worldStopAdventure() {
  if (worldAdventure) worldAdventure.stop();
  worldAdventure = null;
  worldShowQuests([]);
  if (worldShown && worldShown.resetActors) worldShown.resetActors(); // (back to how it's built)
}
// Using a thing: its rules (talk, open…), or an arcade machine's game
function worldUseThing(u) {
  if (u && u.verb === "enter") return worldGoInside();
  if (u && u.verb === "ride") return worldWalk && worldWalk.ride(u);
  if (u && u.verb === "getout") {
    if (worldWalk && !worldWalk.getOut()) {
      worldSays("Get closer to land (or the dock) to get out.", false, true);
      setTimeout(() => worldSays(""), 3000);
    }
    return;
  }
  if (u && u.e) {
    if (worldAdventure) worldAdventure.use(u.e);
  } else worldPlayArcade(u);
}
// Talking: a box at the bottom with who's talking, the words, and Next (or the answers)
let worldTalkDone = null;
function worldTalk(name, words, buttons) {
  worldTalkClose(null);
  return new Promise(function (resolve) {
    worldTalkDone = resolve;
    const box = document.getElementById("worldTalk");
    document.getElementById("worldTalkName").textContent = name || "";
    document.getElementById("worldTalkName").hidden = !name;
    document.getElementById("worldTalkWords").textContent = words;
    const row = document.getElementById("worldTalkButtons");
    row.textContent = "";
    for (const [label, value] of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", () => worldTalkClose(value));
      row.appendChild(b);
    }
    box.hidden = false;
    document.getElementById("worldPlay").classList.add("talking");
    if (worldWalk) worldWalk.pause(true); // (you stand still while you talk)
    row.firstChild.focus();
  });
}
function worldTalkClose(value) {
  const done = worldTalkDone;
  worldTalkDone = null;
  const box = document.getElementById("worldTalk");
  if (box) box.hidden = true;
  const play = document.getElementById("worldPlay");
  if (play) play.classList.remove("talking");
  if (done && worldWalk && worldMode === "play") worldWalk.pause(false);
  if (done) done(value);
}
// A big message in the middle (a quest done, "You found it!")
function worldBanner(words) {
  const b = document.getElementById("worldBanner");
  if (!b) return;
  b.textContent = words;
  b.hidden = false;
  b.classList.remove("pop");
  void b.offsetWidth;
  b.classList.add("pop");
  clearTimeout(worldBanner.timer);
  worldBanner.timer = setTimeout(() => (b.hidden = true), 2800);
}
// Your quests on this island (from its rules), top left
function worldShowQuests(list) {
  worldShowQuests.island = list;
  worldQuestCard();
}
function worldSound(name) {
  if (typeof playSunriseNotes !== "function") return;
  const notes = {
    chime: [[0, 880, 0.15, 0.15], [0.12, 1320, 0.3, 0.15]],
    magic: [[0, 660, 0.1, 0.12], [0.08, 880, 0.1, 0.12], [0.16, 1100, 0.1, 0.12], [0.24, 1320, 0.3, 0.12]],
    door: [[0, 196, 0.12, 0.2], [0.1, 147, 0.2, 0.2]],
    win: [[0, 523, 0.15, 0.18], [0.15, 659, 0.15, 0.18], [0.3, 784, 0.35, 0.18]],
    oops: [[0, 330, 0.15, 0.15], [0.15, 262, 0.3, 0.15]],
  }[name];
  if (notes) playSunriseNotes(notes);
}
// A thing's rules: its name, and its blocks (Maker's editor, World's blocks)
function worldOpenRules(e) {
  if (!worldBuilder || typeof makerBlocksEditor !== "function") return;
  let stacks = makerCleanStacks(e.b || [], "world");
  let dialog = document.getElementById("worldRulesDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldRulesDialog";
  const h = document.createElement("h3");
  h.textContent = "Rules: what it does";
  const label = document.createElement("label");
  label.className = "worldRulesName";
  const words = document.createElement("span");
  words.textContent = "Its name";
  const name = document.createElement("input");
  name.id = "worldRulesName";
  name.maxLength = 30;
  name.value = e.n || "";
  name.placeholder = "The king, Treasure chest…";
  name.autocomplete = "off";
  label.append(words, name);
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Start with a When block (like “when you talk to this”), then put blocks under it. Try it in Play.";
  const holder = document.createElement("div");
  holder.id = "worldRulesBlocks";
  holder.className = "worldRulesBlocks";
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  let keep = false;
  cancel.addEventListener("click", () => dialog.close());
  done.addEventListener("click", () => ((keep = true), dialog.close()));
  close.append(cancel, done);
  dialog.append(h, label, p, holder, close);
  dialog.addEventListener("close", function () {
    dialog.remove();
    if (keep && worldBuilder) worldBuilder.setRules(e, { n: name.value.trim().slice(0, 30), b: makerCleanStacks(stacks, "world") });
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  const named = () => (worldShown ? worldShown.entries.filter((x) => x.n && x !== e).map((x) => [x.n, x.n]) : []);
  const ed = makerBlocksEditor(holder, {
    stacks,
    things: () => [],
    set: "world",
    kinds: worldRuleKinds,
    choices: { worldThings: () => [["", "(pick a thing)"], ["this", "this"]].concat(named()) },
    before: function () {},
    changed: function () {},
    setStacks: (s) => (stacks = s),
  });
  if (ed && ed.show) ed.show();
  dialog.worldEditor = ed; // (for tests)
  dialog.worldStacks = () => stacks;
}
// The example: a king with a key, and a treasure chest that only opens once you've talked to him
async function worldPlaceTreasureHunt() {
  if (!worldBuilder || !worldShown) return;
  const B = function (type, f, extra) {
    const b = makerNewBlock(type);
    Object.assign(b.f, f || {});
    return Object.assign(b, extra || {});
  };
  const t = worldShown.view.controls.target;
  const [tx, tz] = worldShown.toTiles(t.x, t.z);
  const place = async function (id, x, z, rules) {
    if (worldBuilder.state().picked !== id) worldBuilder.pickTray({ id, w: 1 });
    await worldBuilder.tapTile(x, z);
    const e = worldBuilder.selected();
    if (e && e.a === id) worldBuilder.setRules(e, rules);
    return e;
  };
  await place("sunrise.person_knight", tx - 1, tz, {
    n: "The king",
    b: [
      { id: makerId(), x: 16, y: 16, blocks: [B("w_start"), B("w_quest", { text: "Talk to the king" })] },
      {
        id: makerId(),
        x: 16,
        y: 140,
        blocks: [
          B("w_use", { verb: "talk" }),
          B("w_say", { text: "Hello, traveller! I'm the king of this island." }),
          B("w_say", { text: "My treasure is in the chest. Here's the key!" }),
          B("w_set", { box: "key", n: 1 }),
          B("w_done", { text: "Talk to the king" }),
          B("w_quest", { text: "Open the treasure chest" }),
        ],
      },
    ],
  });
  await place("sunrise.chest", tx + 1, tz, {
    n: "Treasure chest",
    b: [
      {
        id: makerId(),
        x: 16,
        y: 16,
        blocks: [
          B("w_use", { verb: "open" }),
          B("w_ifelse", {}, { cond: B("w_compare", { box: "key", op: "=", n: 1 }), body: [B("w_open"), B("w_done", { text: "Open the treasure chest" })], body2: [B("w_say", { text: "It's locked. Maybe the king has the key?" })] }),
        ],
      },
    ],
  });
  worldBuilder.pickTray(null);
  worldBuildChanged(worldBuilder.state());
  worldSays("A king and a treasure chest! Press Play, then talk to the king.");
  setTimeout(() => worldSays(""), 5000);
}
