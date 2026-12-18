// Sunrise World's feature: your Sunrise things on your island (linked.js
// draws them; view.js asks here for their pictures): paintings of your
// drawings, TVs playing animations, signs, badges, stickers, arcade machines
// with your games; choosing and changing what a thing shows. (Sunrise's own
// names, like Server and the Maker's, are read directly: they're the app's,
// typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)

// ----- Your Sunrise things on your island (phase 5: js/world/linked.js) -----
// A painting shows one of your drawings, a sign a sticker or words, a
// trophy a badge, an arcade machine a game, a TV an animation. The island
// keeps only which one (a "ref"); the pictures are fetched here.
let worldLinkData = null; // (your drawings, games, stickers, badges: fetched once each time World shows)
const worldLinkedItem = (id) => (id && game.parts && game.parts.view ? game.parts.view.madeItems.find((i) => i.id === id && i.shows) : null) || null;
function worldLinks() {
  if (!worldLinkData && (Boolean(game.map) && game.session !== "own")) {
    // (a friend's island: only what's on it, from the server)
    const id = game.world.id;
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
  const row = (Boolean(game.map) && game.session !== "own") ? { state: await Server.worldDrawing(game.world.id, id) } : await Server.getDrawing(id);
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
        /** @type {HTMLDialogElement} */ (dialog).close();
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
        /** @type {HTMLDialogElement} */ (dialog).close();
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
    cancel.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
    close.appendChild(cancel);
    dialog.append(h, p, grid, close);
    dialog.addEventListener("close", function () {
      dialog.remove();
      finish(answer);
    });
    document.body.appendChild(dialog);
    /** @type {HTMLDialogElement} */ (dialog).showModal();
  });
}
// Change what the picked thing shows
async function worldChangeLink() {
  if (!game.builder) return;
  const e = game.builder.selected();
  if (!e || !worldLinkedItem(e.a)) return;
  const ref = await worldChooseLink(e.a, e.ref);
  if (ref && game.builder && game.builder.selected() === e) game.builder.setRef(e, ref);
}
// Play the game in an arcade machine (Maker's player), then back to your island
async function worldPlayArcade(use) {
  if (!use || !use.ref) return tellUser("This arcade machine has no game yet", { words: "Pick one in Build: tap the machine, then Change." });
  const [kind, id] = [use.ref.slice(0, 2), use.ref.slice(2)];
  let row = null;
  try {
    if (kind === "g:" && (Boolean(game.map) && game.session !== "own")) row = await Server.worldGame(game.world.id, id);
    else row = kind === "g:" ? await Server.getDrawing(id) : kind === "f:" ? await Server.sharedGame(id) : null;
  } catch (problem) {
    return tellUser("Couldn't start the game", { words: friendlyError(problem) });
  }
  if (!row || row.deleted_at) return tellUser("That game isn't there any more", { words: "Pick another one in Build: tap the machine, then Change." });
  if (typeof makerPlay !== "function") return;
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  if (game.me) game.me.pause(true);
  makerAfterPlay = function () {
    showScreen("world");
    if (game.me) game.me.pause(false);
  };
  makerBuild();
  showScreen("maker");
  await makerPlay(false, { title: row.title || "Game", state: makerCleanState(row.state, pictures), pictures });
  if (kind === "f:") Server.playedGame(id).catch(function () {}); // (a friend's game: it counts for quests)
}


export default {
  name: "things",
  setup(g) {
    game = g;
  },
  // (what the old screen files still ask of it: world-things.js's old names)
  reset: () => (worldLinkData = null), // (your drawings, games… fetched again: the newest, each time World shows)
  link: (ref, id) => worldLink(ref, id),
  linkedItem: (id) => worldLinkedItem(id),
  chooseLink: (id, current) => worldChooseLink(id, current),
  changeLink: () => worldChangeLink(),
  playArcade: (use) => worldPlayArcade(use),
};
