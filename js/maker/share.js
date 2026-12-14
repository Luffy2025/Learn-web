// Sunrise Maker: sharing games with friends (update 28; docs/MAKER-PLAN.md step M4)
//   * Share (in the editor): your friends can play the shared version, a
//     copy made by the server (rude words starred out). You keep changing
//     yours; "Update the shared version" copies it again. Stop sharing.
//   * Friends can remix it only if you say so; the copy always says
//     "Remixed from … by …"
//   * Send it to a chat: a message with a Play button
//   * Playing a friend's game: ❤️, comments, Remix, Report
//   * Maker page: Friends' games and Recently played
// Only friends (not blocked) ever see a shared game: there's no public list.

const makerShareWords = "🎮 Play my game: ";
let makerViewing = null; // a friend's game being played: { game, owner, title, allow_remix, my_heart, hearts, comments }
let makerSharedGames = []; // friend_games(), the last time it was loaded

async function makerLoadShared() {
  if (!Server.friendGames) return (makerSharedGames = []);
  try {
    makerSharedGames = await Server.friendGames();
  } catch (problem) {
    makerSharedGames = [];
    throw problem;
  }
  await learnPeople([...new Set(makerSharedGames.flatMap((g) => [g.owner, g.remixed_from_owner].filter(Boolean)))]).catch(function () {});
  return makerSharedGames;
}
function makerMineShared(id) {
  return makerSharedGames.find((g) => g.game === id && g.owner === currentUser.id) || null;
}

// ===== The Maker page: Friends' games, Recently played =====
async function makerShowFriendGames(page) {
  let games;
  try {
    games = await makerLoadShared();
  } catch (problem) {
    return; // (no update 28 yet: no sharing, nothing to show)
  }
  if (!document.body.contains(page)) return;
  // My games: Shared or Draft
  for (const card of page.querySelectorAll(".makerGame")) {
    const shared = makerMineShared(card.dataset.id);
    const when = card.querySelector(".makerGameOpen small");
    if (shared && when) when.textContent = when.textContent.replace(/^Draft/, "Shared · ❤ " + shared.hearts + (shared.comments ? " · " + shared.comments + (shared.comments === 1 ? " comment" : " comments") : ""));
  }
  const friends = games.filter((g) => g.owner !== currentUser.id);
  const played = friends.filter((g) => g.played_at).sort((a, b) => (a.played_at < b.played_at ? 1 : -1)).slice(0, 6);
  const add = function (title, list, id, empty) {
    const h = document.createElement("h3");
    h.textContent = title;
    const grid = document.createElement("div");
    grid.className = "makerList";
    grid.id = id;
    for (const g of list) grid.appendChild(makerFriendCard(g));
    page.append(h, grid);
    if (!list.length && empty) {
      const p = document.createElement("p");
      p.className = "makerHomeNote";
      p.textContent = empty;
      page.appendChild(p);
    }
  };
  if (played.length) add("Recently played", played, "makerPlayed");
  add("Friends' games", friends, "makerFriendGames", "No games from your friends yet. When a friend shares one, it's here. (Share yours: open it, then Share.)");
}
function makerFriendCard(g) {
  const card = document.createElement("div");
  card.className = "makerGame makerFriendGame";
  card.dataset.id = g.game;
  const open = document.createElement("button");
  open.type = "button";
  open.className = "makerGameOpen";
  open.title = "Play " + g.title;
  const picture = document.createElement("span");
  picture.className = "makerGamePicture";
  if (typeof g.thumbnail === "string" && g.thumbnail.startsWith("data:image/")) {
    const img = document.createElement("img");
    img.src = g.thumbnail;
    img.alt = "";
    picture.appendChild(img);
  } else picture.appendChild(iconElement("gamepad-2"));
  const name = document.createElement("b");
  name.textContent = g.title;
  const by = document.createElement("small");
  by.textContent = "by " + nameOf(g.owner) + " · ❤ " + g.hearts;
  const play = document.createElement("span");
  play.className = "makerGameEdit";
  setIconLabel(play, "play", "Play");
  open.append(picture, name, by, play);
  open.addEventListener("click", () => makerPlayShared(g.game));
  card.appendChild(open);
  return card;
}

// ===== Share (in the editor) =====
async function makerOpenShare() {
  if (!maker) return;
  let dialog = document.getElementById("makerShareDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerShareDialog";
  dialog.setAttribute("aria-labelledby", "makerShareTitle");
  const title = document.createElement("h3");
  title.id = "makerShareTitle";
  setIconLabel(title, "share-2", "Share “" + maker.title + "”");
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Only your friends can play it. They play the shared version: changes you make afterwards stay yours until you press Update. Rude words are starred out.";
  const status = document.createElement("p");
  status.className = "makerShareStatus";
  status.id = "makerShareStatus";
  status.setAttribute("role", "status");
  status.textContent = "Loading…";
  const remixLine = document.createElement("label");
  remixLine.className = "makerProp";
  const remix = document.createElement("input");
  remix.type = "checkbox";
  remix.id = "makerShareRemix";
  const remixWords = document.createElement("span");
  remixWords.textContent = "Friends can remix it (make their own copy to change). It always says you made it.";
  remixLine.append(remix, remixWords);
  const buttons = document.createElement("div");
  buttons.className = "makerShareButtons";
  dialog.append(title, about, status, remixLine);
  if (maker.remix) {
    const credit = document.createElement("p");
    credit.className = "makerAddAbout";
    credit.textContent = "It will say “Remixed from " + maker.remix.title + " by " + nameOf(maker.remix.owner) + "”.";
    dialog.appendChild(credit);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(buttons, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
  const game = maker;
  // (a game a friend is building with you: only they share it)
  if (game.owner && game.owner !== currentUser.id) {
    status.textContent = "Made by " + nameOf(game.owner) + ": only they can share it with their friends, or invite more people to build it.";
    remixLine.hidden = true;
    about.hidden = true;
    return;
  }
  const show = async function () {
    let mine = null;
    try {
      await makerLoadShared();
      mine = makerMineShared(game.id);
    } catch (problem) {
      status.textContent = /friend_games|function/.test(String(problem && problem.message)) ? "Sharing needs the server's update 28 first." : friendlyError(problem);
      return;
    }
    if (!dialog.open || maker !== game) return;
    buttons.textContent = "";
    remix.checked = mine ? mine.allow_remix : remix.checked;
    status.textContent = mine ? "Shared with your friends · ❤ " + mine.hearts + " · " + mine.comments + (mine.comments === 1 ? " comment" : " comments") : "Not shared yet: only you can see it.";
    const button = function (icon, words, id, go, red) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = id;
      b.className = red ? "makerShareStop" : "makerAddThing";
      setIconLabel(b, icon, words);
      b.addEventListener("click", async function () {
        b.disabled = true;
        try {
          await go();
        } catch (problem) {
          status.textContent = friendlyError(problem);
        }
        b.disabled = false;
      });
      buttons.appendChild(b);
    };
    const share = async function () {
      status.textContent = "Sharing…";
      await makerSaveNow(); // (the server copies the saved game)
      await Server.shareGame(game.id, remix.checked);
      await show();
      status.textContent = (mine ? "Updated! Your friends play this version now. " : "Shared! Your friends can play it now. ") + status.textContent;
    };
    if (!mine) button("share-2", "Share with my friends", "makerShareGo", share);
    else {
      button("cloud-upload", "Update the shared version", "makerShareGo", share);
      button("send", "Send it to a chat", "makerShareSend", async () => makerSendToChat(game.title, status));
      if (mine.comments) button("message-circle", "See the comments", "makerShareComments", async () => makerOpenComments(game.id, currentUser.id));
      button("x", "Stop sharing", "makerShareStop", async function () {
        if (!(await askYesNo("Stop sharing “" + game.title + "”?", { words: "Friends can't play it any more, and its hearts and comments go. Your game stays.", yes: "Stop sharing", no: "Keep sharing" }))) return;
        await Server.unshareGame(game.id);
        await show();
        status.textContent = "Not shared any more. " + status.textContent;
      }, true);
    }
    button("users", "Build it together", "makerShareBuild", async function () {
      dialog.close();
      await makerInviteBuilders(game); // (together.js)
    });
  };
  // (changing remix on a shared game: update it straight away)
  remix.addEventListener("change", async function () {
    if (!makerMineShared(game.id)) return;
    try {
      await Server.shareGame(game.id, remix.checked);
      await show();
    } catch (problem) {
      status.textContent = friendlyError(problem);
    }
  });
  await show();
}
// Send it to a chat: a message with a Play button
function makerSendToChat(title, status) {
  const list = (typeof chats !== "undefined" ? chats : []).slice(0, 30);
  let dialog = document.getElementById("makerSendDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerSendDialog";
  const h = document.createElement("h3");
  setIconLabel(h, "send", "Send it to…");
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Your friends there get a Play button. (Only your friends can play it.)";
  const grid = document.createElement("div");
  grid.className = "makerSendList";
  for (const chat of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerSendChat";
    b.dataset.chat = chat.id;
    b.textContent = chatTitle(chat);
    b.addEventListener("click", async function () {
      b.disabled = true;
      try {
        await Server.sendMessage(chat.id, makerShareWords + title, null, null);
        dialog.close();
        if (status) status.textContent = "Sent to " + chatTitle(chat) + "!";
      } catch (problem) {
        about.textContent = friendlyError(problem);
        b.disabled = false;
      }
    });
    grid.appendChild(b);
  }
  if (!list.length) about.textContent = "You haven't any chats yet.";
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, about, grid, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// The message in a chat: a Play button (chat.js showMessageWords)
function makerShareMessage(el, body, message) {
  el.classList.add("autoMessage");
  const title = body.slice(makerShareWords.length);
  setIconLabel(el, "gamepad-2", "Play my game: " + title);
  if (!message || message.sender === currentUser.id) return;
  const play = document.createElement("button");
  play.type = "button";
  play.className = "makerChatPlay";
  setIconLabel(play, "play", "Play");
  play.addEventListener("click", async function () {
    try {
      await makerLoadShared();
    } catch (problem) {
      tellUser("Couldn't open it", { words: friendlyError(problem) });
      return;
    }
    const g = makerSharedGames.find((x) => x.owner === message.sender && x.title === title);
    if (!g) return tellUser("That game isn't shared any more", { words: "Or it has a new name. Look in Games → Make your own → Friends' games." });
    makerPlayShared(g.game);
  });
  el.appendChild(play);
}

// ===== Playing a friend's game =====
async function makerPlayShared(id) {
  let row;
  try {
    row = await Server.sharedGame(id);
  } catch (problem) {
    tellUser("Couldn't open it", { words: friendlyError(problem) });
    return;
  }
  if (!row) return tellUser("That game isn't shared any more");
  const info = makerSharedGames.find((g) => g.game === id) || {};
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  makerViewing = {
    game: id,
    owner: row.owner,
    title: row.title,
    allow_remix: row.allow_remix,
    remixed_from_title: row.remixed_from_title,
    remixed_from_owner: row.remixed_from_owner,
    hearts: info.hearts || 0,
    my_heart: Boolean(info.my_heart),
  };
  await learnPeople([row.owner, row.remixed_from_owner].filter(Boolean)).catch(function () {});
  makerBuild();
  showScreen("maker");
  setAppMode("games");
  await makerPlay(false, { title: row.title, state: makerCleanState(row.state, pictures), pictures });
  Server.playedGame(id).catch(function () {}); // (Recently played)
}
// The play bar's extras for a friend's game (maker.js makerPlay)
function makerShowViewing() {
  const box = document.getElementById("makerPlayExtras");
  if (!box) return;
  box.textContent = "";
  box.hidden = !makerViewing;
  if (!makerViewing) return;
  const v = makerViewing;
  const by = document.createElement("small");
  by.className = "makerPlayBy";
  by.id = "makerPlayBy";
  by.textContent = "by " + nameOf(v.owner) + (v.remixed_from_title ? " · remixed from " + v.remixed_from_title + (v.remixed_from_owner ? " by " + nameOf(v.remixed_from_owner) : "") : "");
  const heart = document.createElement("button");
  heart.type = "button";
  heart.id = "makerHeart";
  heart.className = "makerHeart" + (v.my_heart ? " on" : "");
  heart.setAttribute("aria-pressed", String(v.my_heart));
  heart.title = v.my_heart ? "Take your heart back" : "Give it a heart";
  setIconLabel(heart, "heart", String(v.hearts));
  heart.addEventListener("click", async function () {
    const on = !v.my_heart;
    try {
      await Server.heartGame(v.game, on);
    } catch (problem) {
      return;
    }
    v.my_heart = on;
    v.hearts += on ? 1 : -1;
    makerShowViewing();
  });
  const talk = document.createElement("button");
  talk.type = "button";
  talk.id = "makerTalk";
  talk.className = "roundButton";
  talk.title = "Comments";
  talk.setAttribute("aria-label", "Comments");
  talk.appendChild(iconElement("message-circle"));
  talk.addEventListener("click", () => makerOpenComments(v.game, v.owner));
  const more = dotsButton(() =>
    (v.allow_remix ? [{ icon: "copy-plus", label: "Remix: make my own copy", action: makerRemix }] : []).concat([
      { icon: "flag", label: "Report this game", red: true, action: makerReportGame },
    ]),
  );
  more.id = "makerPlayMore";
  box.append(by, heart, talk, more);
}
async function makerRemix() {
  const v = makerViewing;
  if (!v) return;
  let id;
  try {
    id = await Server.remixGame(v.game);
  } catch (problem) {
    tellUser("Couldn't remix it", { words: /up to 20 games/.test(String(problem && problem.message)) ? "You can have up to 20 games. Delete one to make a new one." : friendlyError(problem) });
    return;
  }
  makerStopPlaying();
  makerViewing = null;
  await openMakerGame(id);
  makerSays("Your own copy of " + v.title + ": change anything you like. It says it's a remix of " + nameOf(v.owner) + "'s game.");
}
function makerReportGame() {
  const v = makerViewing;
  if (!v) return;
  openReport(v.owner); // (report.js: about the person who made it)
  const details = document.getElementById("reportDetails");
  if (details) details.value = "About their Maker game “" + v.title + "”";
}

// ===== Comments =====
async function makerOpenComments(game, owner) {
  let dialog = document.getElementById("makerCommentsDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerCommentsDialog";
  dialog.setAttribute("aria-labelledby", "makerCommentsTitle");
  const h = document.createElement("h3");
  h.id = "makerCommentsTitle";
  setIconLabel(h, "message-circle", "Comments");
  const list = document.createElement("div");
  list.className = "makerComments";
  list.id = "makerCommentList";
  const form = document.createElement("form");
  form.className = "makerCommentForm";
  const box = document.createElement("textarea");
  box.id = "makerCommentBox";
  box.maxLength = 200;
  box.rows = 2;
  box.placeholder = "Say something nice about it";
  box.setAttribute("aria-label", "Your comment");
  const send = document.createElement("button");
  send.type = "submit";
  send.id = "makerCommentSend";
  setIconLabel(send, "send", "Send");
  form.append(box, send);
  const note = document.createElement("p");
  note.className = "makerAddNote";
  note.setAttribute("role", "status");
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, list, form, note, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
  const show = async function () {
    let rows;
    try {
      rows = await Server.gameComments(game);
    } catch (problem) {
      note.textContent = friendlyError(problem);
      return;
    }
    await learnPeople([...new Set(rows.map((r) => r.author))]).catch(function () {});
    list.textContent = "";
    if (!rows.length) {
      const p = document.createElement("p");
      p.className = "makerHomeNote";
      p.textContent = "No comments yet.";
      list.appendChild(p);
    }
    for (const r of rows) {
      const line = document.createElement("div");
      line.className = "makerComment";
      const who = document.createElement("b");
      who.textContent = nameOf(r.author);
      const words = document.createElement("span");
      words.className = "makerCommentWords";
      words.textContent = r.body;
      const face = avatarElement(r.author, 32);
      face.classList.add("makerCommentFace");
      line.append(face, who, words);
      if (r.author === currentUser.id || owner === currentUser.id) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "makerCommentDelete";
        del.title = "Delete this comment";
        del.setAttribute("aria-label", "Delete this comment");
        del.appendChild(iconElement("trash-2"));
        del.addEventListener("click", async function () {
          try {
            await Server.deleteGameComment(r.id);
          } catch (problem) {
            note.textContent = friendlyError(problem);
            return;
          }
          show();
        });
        line.appendChild(del);
      }
      list.appendChild(line);
    }
  };
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const words = box.value.trim();
    if (!words) return;
    send.disabled = true;
    try {
      await Server.addGameComment(game, words.slice(0, 200));
      box.value = "";
      note.textContent = "";
    } catch (problem) {
      note.textContent = /row-level|policy/.test(String(problem && problem.message)) ? "You've sent a lot of comments: try again later." : friendlyError(problem);
    }
    send.disabled = false;
    show();
  });
  await show();
}
