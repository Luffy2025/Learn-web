// More on profiles (update 23): banners, levels and close friends
//
// Banner: like Discord's. A wide picture right across the top of your
// profile, with your profile picture half over its bottom edge. One of
// your drawings or a photo (Settings → Your profile → Banner); without
// one, your profile colour fills it.
// Levels: points for drawing, challenges, games, posts and badges (the
// database works them out: update_my_level). Your level shows on your
// profile, by your name in Friends, and on the Badges card. Some picture
// frames unlock at levels (unlocks.js).
// Close friends: a friend's ⋮ menu → Add to close friends. A post (Post a
// drawing → "Only my close friends") or your status line (Settings → Your
// profile) can be for them only.

let myLevel = 1;
let myPoints = 0;
const closeFriendIds = new Set();

// ----- Levels -----
// After your badges load (fun.js checkBadges): your points and level again
async function refreshLevel(announce) {
  if (!currentUser || !Server.updateMyLevel) return;
  let row;
  try {
    row = await Server.updateMyLevel();
  } catch (problem) {
    return; // (no update 23 on the server yet: no levels)
  }
  if (!row) return;
  const before = Number(localStorage.getItem("sunrise-level-" + currentUser.id)) || 0;
  myLevel = Number(row.level) || 1;
  myPoints = Number(row.points) || 0;
  try {
    localStorage.setItem("sunrise-level-" + currentUser.id, String(myLevel));
  } catch (problem) {
    // (fine)
  }
  if (people[currentUser.id]) people[currentUser.id].level = myLevel;
  if (announce && before && myLevel > before) showLevelToast(myLevel);
  showFunBar();
  refreshUnlocks(announce && before > 0); // (levels unlock frames)
}
// Points for the next level (level n starts at 40 × (n − 1)²)
function pointsForLevel(level) {
  return 40 * (level - 1) * (level - 1);
}
function showLevelToast(level) {
  const toast = document.createElement("div");
  toast.className = "badgeToast levelToast";
  const icon = document.createElement("span");
  icon.className = "badgeToastIcon levelBadge";
  icon.textContent = String(level);
  const words = document.createElement("div");
  const top = document.createElement("small");
  top.textContent = "Level up!";
  const name = document.createElement("b");
  name.textContent = "You're level " + level;
  words.append(top, name);
  toast.append(icon, words);
  toast.addEventListener("click", openBadges);
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("going"), 4000);
  setTimeout(() => toast.remove(), 4600);
}
// A little "Lv 5" chip (by a name)
function levelChip(level) {
  const chip = document.createElement("span");
  chip.className = "levelChip";
  chip.textContent = "Lv " + level;
  chip.title = "Level " + level;
  return chip;
}

// ----- The profile window: the banner and the level -----
function showProfileExtras(person, id) {
  const dialog = document.getElementById("profileDialog");
  let banner = document.getElementById("profileBanner");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "profileBanner";
    banner.setAttribute("role", "img");
    dialog.insertBefore(banner, document.getElementById("profileTop"));
  }
  const picture = person && !person.hidden && typeof person.banner === "string" && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(person.banner) ? person.banner : "";
  // (their picture; without one, their profile colour fills it: css/chat.css)
  banner.style.backgroundImage = picture ? 'url("' + picture + '")' : "";
  banner.setAttribute("aria-label", picture ? "Their banner" : "");
  dialog.classList.toggle("hasBanner", Boolean(picture));
  const who = dialog.querySelector(".profileWho");
  let chip = document.getElementById("profileLevel");
  if (chip) chip.remove();
  const level = Number(person && person.level) || (id === currentUser.id ? myLevel : 0);
  if (level > 0) {
    chip = levelChip(level);
    chip.id = "profileLevel";
    if (id === currentUser.id && myPoints) chip.title = "Level " + level + ": " + myPoints + " points (" + Math.max(0, pointsForLevel(level + 1) - myPoints) + " more for level " + (level + 1) + ")";
    who.insertBefore(chip, document.getElementById("profileUser"));
  }
}

// ----- Settings → Your profile: Banner, and Close friends -----
// (profile.js showProfileChoices adds these rows)
function profileMoreRows(addRow, info) {
  // Banner
  let row = addRow(settingRow("Banner", "One of your drawings, wide, at the top of your profile."));
  const box = document.createElement("div");
  box.className = "bannerChoice";
  if (info.banner) {
    const now = document.createElement("img");
    now.className = "bannerNow";
    now.src = info.banner;
    now.alt = "Your banner";
    box.appendChild(now);
  }
  const pick = document.createElement("button");
  pick.type = "button";
  pick.id = "bannerPick";
  setIconLabel(pick, "palette", "One of my drawings");
  pick.addEventListener("click", () => pickBanner(box));
  // (or a photo from your phone or computer)
  const upload = document.createElement("button");
  upload.type = "button";
  upload.id = "bannerUpload";
  setIconLabel(upload, "image", "Upload a photo");
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  file.id = "bannerFile";
  file.addEventListener("change", async function () {
    const chosen = file.files && file.files[0];
    file.value = "";
    if (!chosen) return;
    try {
      await saveBanner(await bannerPicture(await createImageBitmap(chosen)));
    } catch (problem) {
      profileSaysSo("Sunrise couldn't use that photo. Try a JPG or PNG.");
    }
  });
  upload.addEventListener("click", () => file.click());
  box.append(pick, upload, file);
  if (info.banner) {
    const off = document.createElement("button");
    off.type = "button";
    off.id = "bannerRemove";
    setIconLabel(off, "x", "Take it off");
    off.addEventListener("click", () => saveBanner(null));
    box.appendChild(off);
  }
  row.appendChild(box);
  // Your status: for everyone, or close friends only
  row = addRow(settingRow("Status for close friends only", "Only your close friends see your status line."));
  row.classList.add("switchRow");
  const sw = toggleSwitch(Boolean(info.status_close), () => saveProfileChoice("status_close", !info.status_close, !info.status_close ? "Saved: only close friends see your status." : "Saved: all your friends see your status."), "Status for close friends only");
  sw.id = "statusCloseSwitch";
  row.appendChild(sw);
  // Close friends
  row = addRow(settingRow("Close friends", "Friends who see posts and a status meant only for close friends. (Or a friend's ⋮ menu.)"));
  const list = document.createElement("div");
  list.className = "contestFriends closeFriendList";
  list.id = "closeFriendList";
  const mine = friends.filter((f) => f.state === "friends");
  for (const f of mine) {
    const label = document.createElement("label");
    label.className = "contestFriend";
    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.value = f.id;
    tick.checked = closeFriendIds.has(f.id);
    tick.addEventListener("change", () => setCloseFriend(f.id, tick.checked));
    label.append(tick, avatarElement(f.id, 28), document.createTextNode(" " + nameOf(f.id)));
    list.appendChild(label);
  }
  if (!mine.length) list.textContent = "No friends yet.";
  row.appendChild(list);
}
async function pickBanner(box) {
  const mine = (typeof allDrawings !== "undefined" ? allDrawings : []).filter((d) => d.owner === currentUser.id && d.picture);
  let grid = box.querySelector(".profileArtChoices");
  if (grid) {
    grid.remove();
    return;
  }
  grid = document.createElement("div");
  grid.className = "profileArtChoices";
  grid.id = "bannerChoices";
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
      try {
        await saveBanner(await bannerPicture(await createImageBitmap(await (await fetch(d.picture)).blob())));
      } catch (problem) {
        profileSaysSo(friendlyError(problem));
        for (const b of grid.querySelectorAll("button")) b.disabled = false;
      }
    });
    grid.appendChild(choice);
  }
  if (!mine.length) grid.textContent = "No drawings of your own yet. Draw something, then come back!";
  box.appendChild(grid);
}
// A picture made the banner's shape (3 wide for each 1 tall: the middle
// of it), small enough to keep with your profile
async function bannerPicture(source) {
  const want = 3;
  let sw = source.width;
  let sh = source.height;
  let sx = 0;
  let sy = 0;
  if (sw / sh > want) {
    sx = (sw - sh * want) / 2;
    sw = sh * want;
  } else {
    sy = (sh - sw / want) / 2;
    sh = sw / want;
  }
  for (const [width, quality] of [[1200, 0.8], [900, 0.7], [750, 0.6], [600, 0.5]]) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(width, Math.round(sw)) || width;
    canvas.height = Math.round(canvas.width / want);
    const p = canvas.getContext("2d");
    p.fillStyle = "white"; // (see-through drawings on white)
    p.fillRect(0, 0, canvas.width, canvas.height);
    p.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    let picture = canvas.toDataURL("image/webp", quality);
    if (!picture.startsWith("data:image/webp")) picture = canvas.toDataURL("image/jpeg", quality);
    if (picture.length < 190000) return picture;
  }
  throw new Error("That picture is too big.");
}
async function saveBanner(picture) {
  try {
    await Server.setBanner(picture);
  } catch (problem) {
    profileSaysSo(/banner/.test(String(problem && problem.message)) ? "Banners need the server's update 23 first." : friendlyError(problem));
    return;
  }
  if (myProfileInfo) myProfileInfo.banner = picture;
  profileSaysSo(picture ? "Saved: your banner is on your profile." : "Saved: no banner.");
  showProfileChoices();
}

// ----- Friends' banners behind their chats (update 24) -----
// Each friend's banner shows faintly behind your chat with them (the chat
// list), their row in Friends, and the top of an open chat with them
let bannersLoadedAt = 0;
async function loadFriendBanners(force) {
  if (!currentUser || !Server.friendBanners) return;
  if (!force && Date.now() - bannersLoadedAt < 120000) return; // (pictures: not too often)
  bannersLoadedAt = Date.now();
  let rows;
  try {
    rows = await Server.friendBanners();
  } catch (problem) {
    return; // (no update 24 yet)
  }
  const has = new Set();
  for (const row of rows) {
    has.add(row.id);
    people[row.id] = people[row.id] || { id: row.id };
    people[row.id].banner = row.banner;
  }
  for (const f of friends) if (people[f.id] && !has.has(f.id)) people[f.id].banner = null;
  renderChatList();
  renderFriends();
  renderChatHeader();
}
// Put someone's banner behind a row (or take it away)
function rowBanner(element, id) {
  const banner = id && people[id] && people[id].banner;
  const ok = typeof banner === "string" && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(banner);
  element.classList.toggle("rowBanner", ok);
  if (ok) element.style.setProperty("--row-banner", 'url("' + banner + '")'); // (their picture, faded: css/chat.css)
  else element.style.removeProperty("--row-banner");
  return element;
}

// ----- Close friends -----
async function loadCloseFriends() {
  if (!currentUser || !Server.closeFriends) return;
  try {
    const ids = await Server.closeFriends();
    closeFriendIds.clear();
    for (const id of ids) closeFriendIds.add(id);
  } catch (problem) {
    // (no update 23 yet)
  }
}
async function setCloseFriend(id, close) {
  try {
    await Server.setCloseFriend(id, close);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    profileSaysSo(friendlyError(problem));
    return;
  }
  if (close) closeFriendIds.add(id);
  else closeFriendIds.delete(id);
  const words = close ? nameOf(id) + " is one of your close friends now." : nameOf(id) + " isn't on your close friends any more.";
  setChatStatus(words);
  profileSaysSo(words);
}
// For a friend's ⋮ menu (chat.js friendMenuItems)
function closeFriendMenuItem(id) {
  const close = closeFriendIds.has(id);
  return { icon: "star", label: close ? "Take off close friends" : "Add to close friends", action: () => setCloseFriend(id, !close) };
}
