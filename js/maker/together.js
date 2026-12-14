// Sunrise Maker: building a game together, and games on profiles (docs/MAKER-PLAN.md step M6)
//
// Building together: the game's maker invites friends (Share → Build it
// together: the same invite as drawing together, update 29 says it's a
// game). Everyone it's shared with can open it and change it, taking
// turns: whoever opened it first changes it, the others watch it change
// (and can play it). When they close it, it's the next person's turn.
//   * It's saved carefully: if someone else saved it since you got it,
//     you're asked (keep yours, or load theirs) instead of losing work
//   * The live channel is the drawing one (Server.joinDrawing): who's here,
//     and "I saved it" so the watchers load the new version
// Games on profiles: a friend's profile shows the games they've shared.

let makerTogether = null; // { link, people, watching (who's changing it, or null) }

function makerJoinTogether() {
  makerLeaveTogether();
  if (!maker || !Server.joinDrawing) return;
  const game = maker;
  const me = { id: currentUser.id, displayName: currentUser.displayName, at: Date.now() };
  game.joinedAt = me.at;
  makerTogether = { game: game.id, people: [], watching: null };
  makerTogether.link = Server.joinDrawing(game.id, me, {
    change(payload) {
      if (payload && payload.maker === "saved" && makerTogether && makerTogether.watching) makerReloadGame();
    },
    people(list) {
      if (!makerTogether || maker !== game) return;
      makerTogether.people = Array.isArray(list) ? list : [];
      makerWhoChanges();
    },
    status() {},
    cursor() {},
    comments() {},
  });
}
function makerLeaveTogether() {
  if (makerTogether && makerTogether.link) makerTogether.link.stop();
  makerTogether = null;
  makerShowTogether(null);
}
// Who changes it: whoever opened it first (the others watch)
function makerWhoChanges() {
  const mine = maker.joinedAt;
  const first = makerTogether.people
    .filter((p) => p && p.at && (p.at < mine || (p.at === mine && String(p.id) < String(currentUser.id))))
    .sort((a, b) => a.at - b.at)[0];
  const was = makerTogether.watching;
  makerTogether.watching = first || null;
  makerShowTogether(first || null);
  if (was && !first) {
    // Their turn's over: the newest version first, then it's yours
    makerReloadGame().then(() => makerSays(nameOf(was.id, was.name) + " has finished: it's your turn to change it."));
  }
}
function makerShowTogether(changer) {
  const app = document.getElementById("makerApp");
  if (!app) return;
  app.classList.toggle("makerWatching", Boolean(changer));
  const title = document.getElementById("makerTitle");
  if (title) title.readOnly = Boolean(changer);
  let bar = document.getElementById("makerTogetherBar");
  const others = makerTogether ? makerTogether.people.filter((p) => p && p.at) : [];
  if (!changer && !others.length) {
    if (bar) bar.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "makerTogetherBar";
    bar.className = "makerTogetherBar";
    bar.setAttribute("role", "status");
    document.querySelector("#makerApp .makerTop").after(bar);
  }
  bar.classList.toggle("watching", Boolean(changer));
  bar.textContent = "";
  bar.appendChild(iconElement(changer ? "eye" : "users"));
  const words = document.createElement("span");
  words.textContent = changer
    ? nameOf(changer.id, changer.name) + " is changing it now. You can watch it change, and play it. When they've finished, it's your turn."
    : others.map((p) => nameOf(p.id, p.name)).join(", ") + (others.length === 1 ? " is" : " are") + " here too, watching. You're changing it.";
  bar.appendChild(words);
}
// The newest saved version (someone else changed it)
async function makerReloadGame() {
  if (!maker) return;
  const game = maker;
  let row;
  try {
    row = await Server.getDrawing(game.id);
  } catch (problem) {
    return;
  }
  if (!row || maker !== game) return;
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  game.title = row.title;
  game.state = makerCleanState(row.state, pictures);
  game.pictures = pictures;
  game.loadedAt = row.updated_at;
  game.unsaved = false;
  game.saveProblem = null;
  for (const src of Object.values(pictures)) makerImage(src);
  makerUseShape(game.state.stage);
  game.sceneAt = Math.min(game.sceneAt || 0, game.state.scenes.length - 1);
  if (makerPicked && !makerThing(makerPicked)) makerPicked = null;
  makerShowAll();
}
// Saving found someone else's newer version: keep mine, or load theirs?
let makerAsking = false;
async function makerSaveClash(game) {
  if (makerAsking || maker !== game) return;
  makerAsking = true;
  const keep = await askYesNo("Someone else changed “" + game.title + "”", {
    words: "A friend you're building it with saved it while you had it open. Keep your changes (theirs go), or load theirs (your last changes go)?",
    yes: "Keep mine",
    no: "Load theirs",
  });
  makerAsking = false;
  if (maker !== game) return;
  if (keep) {
    game.loadedAt = null; // (save over it)
    game.picturesChanged = true;
    game.unsaved = true;
    makerSaveNow();
  } else makerReloadGame();
}
// Tell the others it's saved (so the watchers load it)
function makerTellSaved() {
  if (makerTogether && makerTogether.link && !makerTogether.watching) makerTogether.link.send({ maker: "saved" });
}

// ----- Share → Build it together (the drawing-together invite, for a game) -----
async function makerInviteBuilders(game) {
  await openShareDialog(game.id); // (sharing.js: tick friends; they say yes in their notifications)
  document.getElementById("shareTitle").textContent = "Build “" + game.title + "” together";
  const intro = document.getElementById("shareIntro");
  if (game.owner === currentUser.id || !game.owner)
    intro.textContent = "Tick friends to build this game with you. They get a message to say yes to. You take turns: whoever opens it first changes it, the others watch.";
}

// ----- Games on profiles -----
// A friend's profile: the games they've shared (you can play them)
async function makerProfileGames(id) {
  const box = document.getElementById("profileArt");
  if (!box || !Server.friendGames) return;
  let holder = document.getElementById("profileMakerGames");
  if (holder) holder.remove();
  try {
    await makerLoadShared();
  } catch (problem) {
    return;
  }
  if (!profileShowing || profileShowing.id !== id) return;
  const games = makerSharedGames.filter((g) => g.owner === id).slice(0, 6);
  if (!games.length) return;
  holder = document.createElement("div");
  holder.id = "profileMakerGames";
  holder.className = "profileMakerGames";
  const h = document.createElement("h3");
  h.className = "profileSectionTitle";
  setIconLabel(h, "gamepad-2", id === currentUser.id ? "My games (shared with friends)" : "Games they made");
  const list = document.createElement("div");
  list.className = "profileMakerList";
  for (const g of games) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "profileMakerGame";
    b.dataset.game = g.game;
    const pic = document.createElement("span");
    pic.className = "makerGamePicture";
    if (typeof g.thumbnail === "string" && g.thumbnail.startsWith("data:image/")) {
      const img = document.createElement("img");
      img.src = g.thumbnail;
      img.alt = "";
      pic.appendChild(img);
    } else pic.appendChild(iconElement("gamepad-2"));
    const name = document.createElement("small");
    name.textContent = g.title + " · ❤ " + g.hearts;
    b.append(pic, name);
    b.title = "Play " + g.title;
    b.addEventListener("click", function () {
      const dialog = document.getElementById("profileDialog");
      if (dialog && dialog.open) dialog.close();
      makerPlayShared(g.game);
    });
    list.appendChild(b);
  }
  holder.append(h, list);
  box.after(holder);
}
