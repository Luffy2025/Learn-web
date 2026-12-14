// Profiles: tap someone's name or picture (in Friends, a chat's top bar,
// a group's messages, a chat's details) and their profile opens: their
// picture, name, @username, status line, a few words about them, when
// they joined, "Online now" or when they were last here (friends only),
// friends you both have, "Add friend" (if you're not friends yet), ⋮
// (Report, Block…), their games, badges and best art: up to 3 of their
// own drawings they picked to show. Tap a drawing to see it big (and
// give it a heart).
// You change your own in Account → Settings → Your profile (the picture,
// display name, status, words, colours, best art and who can see it), at
// the end of this file.
// Kept on the server: update 17 (supabase/updates/update-17-profiles.sql)
// and update 18 (update-18-profiles-more.sql: who can see it, status,
// colour, last seen, hearts, games, badges and friends you both have).

let profileShowing = null; // { id, person, art } of the profile that's open
const profileArtSlots = 3;
const profileBioMost = 160;
const profileStatusMost = 60;
// The colour at the top of a profile ("" = your main colour)
const profileColours = [
  ["", "Sunrise"],
  ["coral", "Coral"],
  ["sky", "Sky"],
  ["mint", "Mint"],
  ["grape", "Grape"],
  ["sun", "Sun"],
  ["night", "Night"],
  ["gold", "Gold"], // (a reward: unlocks.js)
];
// Behind the whole profile ("" = like every window): pictures, then colours
const profileBackgrounds = [
  ["", "Plain"],
  ["sunrise", "Sunrise"],
  ["sunset", "Sunset"],
  ["night-sky", "Night sky"],
  ["ocean", "Ocean"],
  ["forest", "Forest"],
  ["candy", "Candy"],
  ["galaxy", "Galaxy"], // (rewards: unlocks.js)
  ["gold", "Gold shine"],
].concat(profileColours.slice(1).filter((c) => c[0] !== "gold"));
let profileMoreWorks = true; // false = the server doesn't have update 18 yet

// Make a name or picture open that person's profile when tapped
function profileLink(element, id) {
  if (!element || !id) return element;
  element.classList.add("profileLink");
  element.setAttribute("role", "button");
  element.tabIndex = 0;
  element.title = id === currentUser.id ? "Your profile" : "See " + nameOf(id) + "'s profile";
  const open = function (event) {
    event.stopPropagation(); // (not the row's own tap, like opening the chat)
    openProfile(id);
  };
  element.addEventListener("click", open);
  element.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open(event);
    }
  });
  return element;
}

async function openProfile(id) {
  const dialog = document.getElementById("profileDialog");
  profileShowing = { id, person: people[id] || { id, display_name: nameOf(id), username: "" }, art: [], loading: true };
  document.getElementById("profileMessage").textContent = "";
  showProfile();
  if (!dialog.open) dialog.showModal();
  await loadProfile(id);
}
// Ask the server for it (again: after blocking, adding a friend…)
async function loadProfile(id) {
  try {
    let person = Server.profileCard ? await Server.profileCard(id) : undefined;
    if (person === undefined) {
      // (update 18 isn't on the server yet: the update 17 way)
      profileMoreWorks = false;
      const [old, art] = await Promise.all([Server.profileOf(id), Server.profileArt(id).catch(() => [])]);
      person = old ? Object.assign(old, { art: art || [] }) : null;
    } else profileMoreWorks = true;
    if (!profileShowing || profileShowing.id !== id) return; // (closed, or another one opened)
    if (person) {
      profileShowing.person = person;
      people[id] = Object.assign(people[id] || {}, { id, username: person.username, display_name: person.display_name, avatar: person.avatar });
      profileShowing.art = (person.art || []).filter((a) => safePicture(a.picture)).sort((a, b) => a.slot - b.slot);
      // (the names and pictures of friends you both have)
      if (person.mutual && person.mutual.length) await learnPeople(person.mutual.slice(0, 3));
    }
  } catch (problem) {
    if (profileShowing && profileShowing.id === id) document.getElementById("profileMessage").textContent = friendlyError(problem);
  }
  if (!profileShowing || profileShowing.id !== id) return;
  profileShowing.loading = false;
  showProfile();
}
function closeProfile() {
  const dialog = document.getElementById("profileDialog");
  if (dialog.open) dialog.close();
}
document.getElementById("profileDialog").addEventListener("close", function () {
  if (this.open) return; // (closed and opened again straight away: that one's showing now)
  profileShowing = null;
  closeArtView();
});
// Friends changed (you blocked them, they said yes…): show it
function profileFriendsChanged() {
  if (profileShowing && !profileShowing.loading) loadProfile(profileShowing.id);
}

// Fill in the window
function showProfile() {
  const p = profileShowing;
  if (!p) return;
  const person = p.person;
  const mine = p.id === currentUser.id;
  const hidden = Boolean(person.hidden);
  const dialog = document.getElementById("profileDialog");
  dialog.dataset.colour = person.colour || "";
  dialog.dataset.background = person.background || "";
  const face = document.getElementById("profileAvatar");
  face.textContent = "";
  face.appendChild(avatarElement(p.id, 84));
  document.getElementById("profileName").textContent = mine ? currentUser.displayName : nameOf(p.id, person.display_name);
  styleName(document.getElementById("profileName"), p.id); // (their name colour: looks.js)
  showProfileExtras(person, p.id); // (their banner and level: profilemore.js)
  // (a nickname you gave them: their real name is under it)
  const real = !mine && nicknames[p.id] && person.display_name ? person.display_name + " · " : "";
  document.getElementById("profileUser").textContent = person.username ? real + "@" + person.username : "";
  const joined = person.created_at ? new Date(person.created_at) : null;
  document.getElementById("profileJoined").textContent = joined
    ? "Joined " + joined.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })
    : "";
  const seen = document.getElementById("profileSeen");
  seen.textContent = mine ? "" : person.online ? "Online now" : person.last_active ? seenWords(person.last_active) : "";
  seen.classList.toggle("online", Boolean(person.online) && !mine);
  const status = document.getElementById("profileStatus");
  status.textContent = person.status || "";
  status.hidden = !person.status;
  const bio = document.getElementById("profileBio");
  bio.textContent = person.bio || (mine ? "You haven't written anything about yourself yet." : "");
  bio.classList.toggle("empty", !person.bio);
  bio.hidden = hidden || (!person.bio && !mine);
  const secret = document.getElementById("profilePrivate");
  secret.hidden = !hidden;
  secret.textContent = "";
  if (hidden)
    setIconLabel(
      secret,
      person.blocked ? "ban" : "lock",
      person.blocked ? "You blocked them, so you can't see their profile. Unblock them with ⋮." : "This profile is private, so you can only see their name and picture.",
    );
  showMutual(hidden || mine ? [] : person.mutual || []);
  showProfileActions();
  showProfileGames(hidden ? [] : person.games || []);
  showProfileBadges(hidden ? [] : person.badges || []);
  const title = document.getElementById("profileArtTitle");
  title.hidden = hidden || (!p.art.length && !mine);
  showArtCards(
    document.getElementById("profileArt"),
    hidden ? [] : p.art,
    false,
    mine ? "No best art yet: pick up to 3 of your drawings in Edit profile." : "",
    (piece) => openArtView(profileShowing ? profileShowing.art.findIndex((a) => a.slot === piece.slot) : -1), // (by its place: the list may have been loaded again)
  );
  if (!hidden && typeof makerProfileGames === "function") makerProfileGames(p.id); // (games they've shared: js/maker/together.js)
}
// "Seen 5 minutes ago", "Seen yesterday", "Seen on 3 March"
function seenWords(when) {
  const then = new Date(when);
  const minutes = Math.max(0, Math.round((Date.now() - then.getTime()) / 60000));
  if (minutes < 2) return "Seen just now";
  if (minutes < 60) return "Seen " + minutes + " minutes ago";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return "Seen " + hours + (hours === 1 ? " hour ago" : " hours ago");
  const days = Math.round(hours / 24);
  if (days === 1) return "Seen yesterday";
  if (days < 7) return "Seen " + days + " days ago";
  return "Seen on " + then.toLocaleDateString([], { day: "numeric", month: "long" });
}
// "You both know Sam and 2 others", with their pictures
function showMutual(ids) {
  const box = document.getElementById("profileMutual");
  box.textContent = "";
  box.hidden = !ids.length;
  if (!ids.length) return;
  const faces = document.createElement("span");
  faces.className = "profileMutualFaces";
  for (const id of ids.slice(0, 3)) faces.appendChild(avatarElement(id, 28));
  const words = document.createElement("span");
  const others = ids.length - 1;
  words.textContent =
    "You both know " + nameOf(ids[0]) + (ids.length === 2 ? " and " + nameOf(ids[1]) : others > 1 ? " and " + others + " others" : "");
  box.append(faces, words);
}
// Games played, wins, and the game they play most
function showProfileGames(games) {
  const box = document.getElementById("profileGames");
  box.textContent = "";
  const played = games.reduce((n, g) => n + (Number(g.played) || 0), 0);
  box.hidden = !played;
  if (!played) return;
  const won = games.reduce((n, g) => n + (Number(g.won) || 0), 0);
  const most = typeof gameList !== "undefined" ? gameList.find((g) => g.id === games[0].game) : null; // (most played first)
  const tiles = [
    ["gamepad-2", String(played), played === 1 ? "game played" : "games played"],
    ["trophy", String(won), won === 1 ? "win" : "wins"],
  ];
  if (most) tiles.push([most.icon, most.name, "plays most"]);
  for (const [iconName, big, small] of tiles) {
    const tile = document.createElement("div");
    tile.className = "profileGame";
    const b = document.createElement("b");
    b.textContent = big;
    const words = document.createElement("small");
    words.textContent = small;
    tile.append(iconElement(iconName), b, words);
    box.appendChild(tile);
  }
}
// Their badges: point at one (or hold it) for its name
function showProfileBadges(ids) {
  const box = document.getElementById("profileBadges");
  const title = document.getElementById("profileBadgesTitle");
  box.textContent = "";
  const list = typeof badgeList !== "undefined" ? ids.map((id) => badgeList.find((b) => b.id === id)).filter(Boolean) : [];
  box.hidden = title.hidden = !list.length;
  for (const badge of list) {
    const tile = document.createElement("span");
    tile.className = "profileBadge";
    tile.title = badge.name + ": " + badge.how;
    tile.setAttribute("role", "img");
    tile.setAttribute("aria-label", badge.name);
    tile.tabIndex = 0;
    tile.appendChild(badgeIcon(badge)); // (fun.js)
    box.appendChild(tile);
  }
}
// The buttons under the name: Add friend, Accept, Message… and ⋮
// (yours: Edit profile)
function showProfileActions() {
  const p = profileShowing;
  const row = document.getElementById("profileActions");
  row.textContent = "";
  const add = function (iconName, words, action, main) {
    const button = document.createElement("button");
    setIconLabel(button, iconName, words);
    if (main) button.className = "primary";
    if (action) button.addEventListener("click", action);
    else button.disabled = true;
    row.appendChild(button);
    return button;
  };
  if (p.id === currentUser.id) {
    add("pencil", "Edit profile", openProfileSettings, true);
    return;
  }
  const friend = friends.find((f) => f.id === p.id);
  if (blocked.some((b) => b.id === p.id)) {
    add("ban", "You blocked them");
  } else if (friend && friend.state === "friends") {
    const chip = document.createElement("span");
    chip.className = "profileFriends";
    setIconLabel(chip, "users", "Friends");
    row.appendChild(chip);
    add("message-circle", "Message", () => profileMessage(p.id), true);
  } else if (friend && friend.state === "incoming") {
    add("check", "Accept friend request", () => profileFriendJob(async () => {
      await Server.acceptFriend(p.id);
      await chatWithNewFriend(p.id);
    }), true);
    add("x", "Decline", () => profileFriendJob(() => Server.removeFriend(p.id)));
  } else if (friend && friend.state === "outgoing") {
    add("clock", "Friend request sent");
  } else if (p.person.can_add === false) {
    add("user-plus", "Not taking friend requests");
  } else if (p.person.username) {
    add("user-plus", "Add friend", () => profileAddFriend(p.person.username), true);
  }
  // ⋮ Report, Block (and for friends: Nickname, Mute, Unfriend…)
  // (top right, just under the ✕, on the banner: like Discord)
  const more = dotsButton(() => profileMenuItems(p.id)); // (chat.js)
  more.classList.add("profileMore", "profileMoreTop");
  const dialog = document.getElementById("profileDialog");
  for (const old of dialog.querySelectorAll(".profileMoreTop")) old.remove();
  dialog.appendChild(more);
}
function profileMenuItems(id) {
  if (blocked.some((b) => b.id === id))
    return [
      { icon: "circle-check", label: "Unblock", action: () => profileFriendJob(() => Server.unblockUser(id)) },
      { icon: "flag", label: "Report", red: true, action: () => openReport(id, null) },
    ];
  if (isFriend(id)) return friendMenuItems(id).filter((item) => item.icon !== "message-circle"); // (Message is a button already)
  return [
    { icon: "flag", label: "Report", red: true, action: () => openReport(id, null) },
    { icon: "ban", label: "Block", red: true, action: () => block(id) },
  ];
}
async function profileFriendJob(job) {
  try {
    await job();
  } catch (problem) {
    document.getElementById("profileMessage").textContent = friendlyError(problem);
  }
  await refreshFriends(); // (and that shows the profile again: profileFriendsChanged)
  refreshChats();
}
async function profileAddFriend(username) {
  const message = document.getElementById("profileMessage");
  let result;
  try {
    result = await Server.sendFriendRequest(username);
  } catch (problem) {
    message.textContent = friendlyError(problem);
    return;
  }
  message.textContent =
    {
      sent: "Request sent! They'll see it in Notifications and their Friends tab.",
      accepted: "You're friends now!",
      already: "You've already asked them, or you're already friends.",
      blocked: "You blocked them. Unblock them first (⋮).",
      "not-allowed": "They're not taking friend requests from you right now.",
      "too-many": "You've sent lots of requests. Try again later.",
    }[result] || "";
  await refreshFriends();
}
// Message: their chat (made if there isn't one yet), wherever it shows
async function profileMessage(id) {
  let chat = directChatWith(id);
  try {
    if (!chat) {
      if (tooManyChats()) {
        document.getElementById("profileMessage").textContent = "You can have up to " + mostChats + " chats. Delete or leave one first.";
        return;
      }
      await Server.startDirectChat(id);
      await refreshChats();
      chat = directChatWith(id);
    }
  } catch (problem) {
    document.getElementById("profileMessage").textContent = friendlyError(problem);
    return;
  }
  closeProfile();
  if (chat) await openChatFromAlert(chat.id); // (in a drawing: its chat panel. Anywhere else: the Chat app; msgalert.js)
}

// ----- One drawing, big (tap it on a profile) -----
let artViewAt = 0;
function openArtView(index) {
  const p = profileShowing;
  if (!p || !p.art.length || index < 0) return;
  artViewAt = (index + p.art.length) % p.art.length;
  showArtView();
  const dialog = document.getElementById("artViewDialog");
  if (!dialog.open) dialog.showModal();
}
function showArtView() {
  const p = profileShowing;
  if (!p || !p.art.length) return;
  const piece = p.art[artViewAt];
  const mine = p.id === currentUser.id;
  const picture = document.getElementById("artViewPicture");
  picture.src = piece.picture;
  picture.alt = piece.title || "A drawing";
  document.getElementById("artViewTitle").textContent = piece.title || "Untitled";
  document.getElementById("artViewBy").textContent = "By " + (mine ? "you" : nameOf(p.id, p.person.display_name));
  document.getElementById("artViewBack").hidden = document.getElementById("artViewNext").hidden = p.art.length < 2;
  const like = document.getElementById("artViewLike");
  // (hearts need update 18; you can't give your own one)
  like.hidden = mine || piece.likes === undefined;
  setIconLabel(like, "heart", piece.liked ? "Liked" : "Like");
  like.classList.toggle("on", Boolean(piece.liked));
  like.setAttribute("aria-pressed", piece.liked ? "true" : "false");
  like.title = piece.liked ? "Take your heart back" : "Give it a heart";
  const n = Number(piece.likes) || 0;
  document.getElementById("artViewLikes").textContent =
    piece.likes === undefined ? "" : n ? n + (n === 1 ? " heart" : " hearts") : mine ? "No hearts yet" : "";
}
function closeArtView() {
  const dialog = document.getElementById("artViewDialog");
  if (dialog && dialog.open) dialog.close();
}
async function toggleArtLike() {
  const p = profileShowing;
  if (!p) return;
  const piece = p.art[artViewAt];
  const want = !piece.liked;
  const before = { liked: piece.liked, likes: piece.likes };
  piece.liked = want; // (shows straight away; the server's number comes after)
  piece.likes = Math.max(0, (Number(piece.likes) || 0) + (want ? 1 : -1));
  showArtView();
  try {
    piece.likes = await Server.likeArt(piece.drawing_id, want);
  } catch (problem) {
    Object.assign(piece, before);
    document.getElementById("artViewLikes").textContent = friendlyError(problem);
    return;
  }
  if (profileShowing === p) {
    showArtView();
    showProfile();
  }
}
document.getElementById("artViewLike").addEventListener("click", toggleArtLike);
document.getElementById("artViewBack").addEventListener("click", () => openArtView(artViewAt - 1));
document.getElementById("artViewNext").addEventListener("click", () => openArtView(artViewAt + 1));
document.getElementById("artViewClose").addEventListener("click", closeArtView);
document.getElementById("artViewDialog").addEventListener("keydown", function (event) {
  if (event.key === "ArrowLeft") openArtView(artViewAt - 1);
  if (event.key === "ArrowRight") openArtView(artViewAt + 1);
});

// ----- Best art: the cards (on a profile, and in Settings to change) -----
// edit: with Change / Add a drawing and ✕ on each (Settings).
// onOpen(piece): tapping one (on a profile: see it big)
function showArtCards(grid, art, edit, emptyWords, onOpen) {
  grid.textContent = "";
  for (let slot = 0; slot < profileArtSlots; slot++) {
    const piece = art.find((a) => a.slot === slot);
    if (!piece && !edit) continue;
    const card = document.createElement(onOpen && piece && !edit ? "button" : "div");
    card.className = "profileArtCard" + (piece ? "" : " empty");
    if (piece) {
      const picture = document.createElement("img");
      picture.src = piece.picture;
      picture.alt = piece.title || "A drawing";
      picture.loading = "lazy";
      const name = document.createElement("span");
      name.textContent = piece.title || "Untitled";
      card.append(picture, name);
      if (Number(piece.likes) > 0) {
        const hearts = document.createElement("span");
        hearts.className = "profileArtHearts";
        hearts.append(iconElement("heart"), document.createTextNode(String(piece.likes)));
        hearts.title = piece.likes + (piece.likes === 1 ? " heart" : " hearts");
        card.appendChild(hearts);
      }
    }
    if (card.tagName === "BUTTON") {
      card.type = "button";
      card.title = "See " + (piece.title || "it") + " big";
      card.addEventListener("click", () => onOpen(piece));
    }
    if (edit) {
      const pick = document.createElement("button");
      pick.type = "button";
      pick.className = "profileArtPick";
      setIconLabel(pick, piece ? "rotate-ccw" : "plus", piece ? "Change" : "Add a drawing");
      pick.addEventListener("click", () => pickProfileArt(slot));
      card.appendChild(pick);
      if (piece) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "roundButton profileArtRemove";
        remove.title = "Take it off your profile";
        remove.setAttribute("aria-label", "Take it off your profile");
        remove.appendChild(iconElement("x"));
        remove.addEventListener("click", () => removeProfileArt(slot));
        card.appendChild(remove);
      }
    }
    grid.appendChild(card);
  }
  if (!grid.childElementCount && emptyWords) {
    const none = document.createElement("p");
    none.className = "profileNone";
    none.textContent = emptyWords;
    grid.appendChild(none);
  }
}

// ===== Settings → Your profile =====
// Your picture and display name (accounts.js does those), your words and
// your best art. Messages go in the Account window's message line
let myProfileInfo = null; // { id, bio, art }: yours, as the server has them
function openProfileSettings() {
  closeProfile();
  if (!document.getElementById("accountDialog").open) openAccountDialog(); // (accounts.js)
  showAccountTab("Settings");
  document.getElementById("accountDialog").scrollTop = 0; // (Your profile is at the top of Settings, under the tabs)
}
function profileSaysSo(words) {
  document.getElementById("accountMessage").textContent = words;
}
async function showProfileSettings() {
  const words = document.getElementById("profileBioInput");
  document.getElementById("settingsArtList").hidden = true;
  if (!myProfileInfo || myProfileInfo.id !== currentUser.id) {
    myProfileInfo = null; // (someone else was logged in here)
    words.value = "";
    showArtCards(document.getElementById("settingsArt"), [], true);
  }
  try {
    let card = Server.profileCard ? await Server.profileCard(currentUser.id) : undefined;
    profileMoreWorks = card !== undefined;
    if (card === undefined) {
      // (update 18 isn't on the server yet: the update 17 way)
      const [person, art] = await Promise.all([Server.profileOf(currentUser.id), Server.profileArt(currentUser.id).catch(() => [])]);
      card = { bio: person ? person.bio : "", art: art || [] };
    }
    card = card || {};
    myProfileInfo = {
      id: currentUser.id,
      bio: card.bio === undefined ? "" : card.bio,
      art: (card.art || []).filter((a) => safePicture(a.picture)),
      status: card.status || "",
      colour: card.colour || "",
      background: card.background || "",
      who_sees: card.who_sees || "everyone",
      who_adds: card.who_adds || "everyone",
      show_online: card.show_online !== false,
    };
  } catch (problem) {
    profileSaysSo(friendlyError(problem));
    return;
  }
  // (update 17 isn't on the server yet: no words or art)
  words.disabled = myProfileInfo.bio === null;
  document.getElementById("profileBioSave").disabled = words.disabled;
  if (document.activeElement !== words) words.value = myProfileInfo.bio || "";
  words.placeholder = words.disabled ? "Needs the server's update 17 first" : "A few words about you";
  showProfileBioCount();
  showArtCards(document.getElementById("settingsArt"), myProfileInfo.art, true);
  showProfileChoices();
}

// Your status line, your colour, and who can see your profile and add you
// (update 18). Rows at the end of Your profile
const whoSeesChoices = [
  ["everyone", "Everyone", "users"],
  ["friends-of-friends", "Friends of friends", "users-round"],
  ["friends", "Only friends", "lock"],
];
const whoAddsChoices = [
  ["everyone", "Everyone", "users"],
  ["friends-of-friends", "Friends of friends", "users-round"],
  ["nobody", "Nobody", "lock"],
];
function showProfileChoices() {
  const section = document.getElementById("settingsProfile");
  for (const old of section.querySelectorAll(".profileChoiceRow")) old.remove();
  const info = myProfileInfo;
  if (!info) return;
  const addRow = function (row) {
    row.classList.add("profileChoiceRow");
    section.appendChild(row);
    return row;
  };
  if (!profileMoreWorks) {
    addRow(settingRow("Status, colour and privacy", "These need the server's update 18 first (supabase/updates/update-18-profiles-more.sql)."));
    return;
  }
  // Status: one short line
  const status = document.createElement("form");
  status.id = "profileStatusForm";
  status.className = "settingRow";
  status.noValidate = true;
  status.appendChild(settingRow("Status", "One short line your friends see by your name, like “Drawing dragons”.").firstChild);
  const line = document.createElement("div");
  line.className = "profileRowButtons";
  const box = document.createElement("input");
  box.id = "profileStatusInput";
  box.className = "loginInput";
  box.maxLength = profileStatusMost;
  box.placeholder = "What are you up to?";
  box.setAttribute("aria-label", "Status");
  box.value = info.status;
  const save = document.createElement("button");
  save.type = "submit";
  save.id = "profileStatusSave";
  save.textContent = "Save";
  line.append(box, save);
  status.appendChild(line);
  status.addEventListener("submit", function (event) {
    event.preventDefault();
    const words = box.value.trim().slice(0, profileStatusMost);
    saveProfileChoice("status", words, words ? "Saved: your friends see “" + words + "” by your name." : "Saved: no status now.");
  });
  addRow(status);
  // The colour at the top of your profile
  let row = addRow(settingRow("Profile colour", "The top of your profile."));
  const colours = choiceButtons(profileColours, info.colour, (value) =>
    saveProfileChoice("colour", value, "Saved: your profile is " + profileColours.find((c) => c[0] === value)[1] + " now."),
  ); // (settings.js)
  colours.classList.add("profileColourChoices");
  colours.id = "profileColourChoices";
  lockChoices(colours, "colour"); // (rewards you haven't unlocked yet: unlocks.js)
  row.appendChild(colours);
  // …and behind the whole profile
  row = addRow(settingRow("Profile background", "Behind your whole profile."));
  // (little pictures with their names, like Chat background)
  const backs = document.createElement("div");
  backs.className = "settingBacks";
  backs.id = "profileBackgroundChoices";
  for (const [value, name] of profileBackgrounds) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "backChoice profileBack-" + (value || "plain") + (info.background === value ? " on" : "");
    b.dataset.value = value;
    b.setAttribute("aria-pressed", info.background === value ? "true" : "false");
    const sample = document.createElement("span");
    sample.className = "backSample";
    const words = document.createElement("small");
    words.textContent = name;
    b.append(sample, words);
    b.addEventListener("click", () =>
      saveProfileChoice("background", value, "Saved: your profile's background is " + name + " now."),
    );
    backs.appendChild(b);
  }
  lockChoices(backs, "background");
  row.appendChild(backs);
  // A frame for your picture, and a colour for your name (looks.js)
  frameChoiceRows(addRow);
  // Your banner, and close friends (profilemore.js)
  profileMoreRows(addRow, info);
  // Who can see it, and who can add you
  row = addRow(settingRow("Who can see your profile", "Everyone else sees only your name and picture. Someone you block never sees it."));
  const sees = choiceButtons(whoSeesChoices, info.who_sees, (value) =>
    saveProfileChoice("who_sees", value, "Saved: " + whoSeesChoices.find((c) => c[0] === value)[1].toLowerCase() + " can see your profile."),
  );
  sees.id = "whoSeesChoices";
  row.appendChild(sees);
  row = addRow(settingRow("Who can send you friend requests"));
  const adds = choiceButtons(whoAddsChoices, info.who_adds, (value) =>
    saveProfileChoice("who_adds", value, value === "nobody" ? "Saved: nobody can send you friend requests." : "Saved: " + whoAddsChoices.find((c) => c[0] === value)[1].toLowerCase() + " can send you friend requests."),
  );
  adds.id = "whoAddsChoices";
  row.appendChild(adds);
  // Online now / last seen
  row = addRow(settingRow("Show when I'm online", "Friends see a green dot when you're here, and when you were last here."));
  row.classList.add("switchRow");
  const online = toggleSwitch(info.show_online, () => saveShowOnline(!info.show_online), "Show when I'm online");
  online.id = "showOnlineSwitch";
  row.appendChild(online);
}
async function saveProfileChoice(field, value, words) {
  try {
    await Server.setProfileChoices({ [field]: value });
  } catch (problem) {
    profileSaysSo(friendlyError(problem));
    return;
  }
  if (myProfileInfo) myProfileInfo[field] = value;
  if (field === "frame" && typeof frameChosenByHand === "function") frameChosenByHand(); // (a seasonal theme leaves it alone now: seasontheme.js)
  // A frame or name colour: your picture and name everywhere change too (looks.js)
  if (field === "frame" || field === "name_style") {
    people[currentUser.id] = Object.assign(people[currentUser.id] || { id: currentUser.id, username: currentUser.username, display_name: currentUser.displayName, avatar: currentUser.avatar }, { [field]: value });
    showMyAvatar();
  }
  profileSaysSo(words);
  showProfileChoices();
}
async function saveShowOnline(show) {
  try {
    await Server.setShowOnline(show);
  } catch (problem) {
    profileSaysSo(friendlyError(problem));
    return;
  }
  if (myProfileInfo) myProfileInfo.show_online = show;
  profileSaysSo(show ? "Saved: friends can see when you're online." : "Saved: friends won't see when you're online, or when you were last here.");
  showProfileChoices();
}

// Pick one of your own drawings for a place
async function pickProfileArt(slot) {
  const list = document.getElementById("settingsArtList");
  list.textContent = "Loading your drawings…";
  list.hidden = false;
  let drawings = typeof allDrawings !== "undefined" ? allDrawings : [];
  if (!drawings.length) {
    try {
      drawings = await thumbnailAddresses(null, await Server.listDrawings()); // (files.js)
    } catch (problem) {
      list.textContent = friendlyError(problem);
      return;
    }
  }
  const mine = drawings.filter((d) => d.owner === currentUser.id && d.picture);
  list.textContent = "";
  const top = document.createElement("div");
  top.className = "profileArtListTop";
  const words = document.createElement("b");
  words.textContent = "Pick a drawing to show";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => (list.hidden = true));
  top.append(words, cancel);
  list.appendChild(top);
  if (!mine.length) {
    const none = document.createElement("p");
    none.className = "profileNone";
    none.textContent = "No drawings of your own yet. Draw something, then come back!";
    list.appendChild(none);
    return;
  }
  const grid = document.createElement("div");
  grid.className = "profileArtChoices";
  for (const d of mine) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "profileArtChoice";
    const picture = document.createElement("img");
    picture.src = d.picture;
    picture.alt = "";
    const name = document.createElement("span");
    name.textContent = d.title || "Untitled";
    choice.append(picture, name);
    choice.addEventListener("click", async function () {
      for (const b of grid.querySelectorAll("button")) b.disabled = true;
      const title = String(d.title || "").slice(0, 60);
      try {
        const small = await profileArtPicture(d.picture);
        await Server.setProfileArt(slot, d.id, title, small);
        if (!myProfileInfo) myProfileInfo = { id: currentUser.id, bio: "", art: [] };
        myProfileInfo.art = myProfileInfo.art.filter((a) => a.slot !== slot);
        myProfileInfo.art.push({ slot, drawing_id: d.id, title, picture: small });
        list.hidden = true;
        profileSaysSo("Added to your best art.");
        showArtCards(document.getElementById("settingsArt"), myProfileInfo.art, true);
      } catch (problem) {
        profileSaysSo(
          /profile_art/.test(String(problem && problem.message))
            ? "Best art needs the server's update 17 first (supabase/updates/update-17-profiles.sql)."
            : friendlyError(problem),
        );
        for (const b of grid.querySelectorAll("button")) b.disabled = false;
      }
    });
    grid.appendChild(choice);
  }
  list.appendChild(grid);
}
// A small copy of a drawing's picture, as text (it's kept with your profile)
async function profileArtPicture(address) {
  const blob = await (await fetch(address)).blob();
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const pen = canvas.getContext("2d");
  pen.fillStyle = "white"; // (see-through drawings on white, like the home page)
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.8, 0.6, 0.4]) {
    let picture = canvas.toDataURL("image/webp", quality);
    if (!picture.startsWith("data:image/webp")) picture = canvas.toDataURL("image/jpeg", quality);
    if (picture.length < 190000) return picture;
  }
  throw new Error("That picture is too big to show.");
}

async function removeProfileArt(slot) {
  try {
    await Server.removeProfileArt(slot);
  } catch (problem) {
    profileSaysSo(friendlyError(problem));
    return;
  }
  if (myProfileInfo) myProfileInfo.art = myProfileInfo.art.filter((a) => a.slot !== slot);
  profileSaysSo("Taken off your profile.");
  showArtCards(document.getElementById("settingsArt"), myProfileInfo ? myProfileInfo.art : [], true);
}

// Your words
function showProfileBioCount() {
  const box = document.getElementById("profileBioInput");
  document.getElementById("profileBioCount").textContent = box.value.length + " / " + profileBioMost;
}
document.getElementById("profileBioInput").addEventListener("input", showProfileBioCount);
document.getElementById("profileBioForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  const box = document.getElementById("profileBioInput");
  const words = box.value.trim().slice(0, profileBioMost);
  const button = document.getElementById("profileBioSave");
  button.disabled = true;
  try {
    await Server.setBio(words);
    if (myProfileInfo) myProfileInfo.bio = words;
    box.value = words;
    showProfileBioCount();
    profileSaysSo(words ? "Saved: that's on your profile now." : "Saved: your profile has no words now.");
  } catch (problem) {
    profileSaysSo(
      /bio/.test(String(problem && problem.message))
        ? "Your words need the server's update 17 first (supabase/updates/update-17-profiles.sql)."
        : friendlyError(problem),
    );
  }
  button.disabled = false;
});
// (the drawing picker closes with the Account window)
document.getElementById("accountDialog").addEventListener("close", function () {
  document.getElementById("settingsArtList").hidden = true;
});