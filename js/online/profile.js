// Profiles: tap someone's name or picture (in Friends, a chat's top bar,
// a group's messages, a chat's details) and their profile opens: their
// picture, name, @username, a few words about them, when they joined,
// "Add friend" (if you're not friends yet) and their best art: up to 3
// of their own drawings they picked to show. Your own profile (Account →
// "My profile") has Edit, to change your words and pick your best art.
// Kept on the server: update 17 (supabase/updates/update-17-profiles.sql).

let profileShowing = null; // { id, person, art } of the profile that's open
const profileArtSlots = 3;
const profileBioMost = 160;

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

async function openProfile(id, edit) {
  const dialog = document.getElementById("profileDialog");
  profileShowing = { id, person: people[id] || { id, display_name: nameOf(id), username: "" }, art: [] };
  document.getElementById("profileMessage").textContent = "";
  showProfile(Boolean(edit));
  if (!dialog.open) dialog.showModal();
  try {
    const [person, art] = await Promise.all([Server.profileOf(id), Server.profileArt(id).catch(() => [])]);
    if (!profileShowing || profileShowing.id !== id) return; // (closed, or another one opened)
    if (person) {
      profileShowing.person = person;
      people[id] = Object.assign(people[id] || {}, { id, username: person.username, display_name: person.display_name, avatar: person.avatar });
    }
    profileShowing.art = (art || []).filter((a) => safePicture(a.picture));
  } catch (problem) {
    document.getElementById("profileMessage").textContent = friendlyError(problem);
  }
  showProfile(Boolean(edit));
}
function closeProfile() {
  const dialog = document.getElementById("profileDialog");
  if (dialog.open) dialog.close();
}
document.getElementById("profileDialog").addEventListener("close", function () {
  profileShowing = null;
});

// Fill in the window. edit: your own, with the boxes to change it
function showProfile(edit) {
  const p = profileShowing;
  if (!p) return;
  const person = p.person;
  const mine = p.id === currentUser.id;
  const face = document.getElementById("profileAvatar");
  face.textContent = "";
  face.appendChild(avatarElement(p.id, 84));
  document.getElementById("profileName").textContent = mine ? currentUser.displayName : nameOf(p.id, person.display_name);
  // (a nickname you gave them: their real name is under it)
  const real = !mine && nicknames[p.id] && person.display_name ? person.display_name + " · " : "";
  document.getElementById("profileUser").textContent = person.username ? real + "@" + person.username : "";
  const joined = person.created_at ? new Date(person.created_at) : null;
  document.getElementById("profileJoined").textContent = joined
    ? "Joined " + joined.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })
    : "";
  const bio = document.getElementById("profileBio");
  bio.textContent = person.bio || (mine ? "You haven't written anything about yourself yet." : "");
  bio.classList.toggle("empty", !person.bio);
  bio.hidden = edit || (!person.bio && !mine);
  showProfileActions(edit);
  showProfileArt(edit);
  const box = document.getElementById("profileEdit");
  box.hidden = !edit;
  if (edit) {
    const words = document.getElementById("profileBioInput");
    words.value = person.bio || "";
    words.disabled = person.bio === null; // (update 17 isn't on the server yet)
    showProfileBioCount();
  }
}

// The buttons under the name: Add friend, Accept, Message…
function showProfileActions(edit) {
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
    if (edit) add("check", "Done", () => showProfile(false), true);
    else add("pencil", "Edit profile", () => showProfile(true), true);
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
  } else if (p.person.username) {
    add("user-plus", "Add friend", () => profileAddFriend(p.person.username), true);
  }
}
async function profileFriendJob(job) {
  try {
    await job();
  } catch (problem) {
    document.getElementById("profileMessage").textContent = friendlyError(problem);
  }
  await refreshFriends();
  refreshChats();
  if (profileShowing) showProfileActions(false);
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
      blocked: "You blocked them. Unblock them first (Chat → Friends).",
      "too-many": "You've sent lots of requests. Try again later.",
    }[result] || "";
  await refreshFriends();
  if (profileShowing) showProfileActions(false);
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

// ----- Best art -----
function showProfileArt(edit) {
  const p = profileShowing;
  const mine = p.id === currentUser.id;
  const grid = document.getElementById("profileArt");
  grid.textContent = "";
  const title = document.getElementById("profileArtTitle");
  title.hidden = !p.art.length && !mine;
  for (let slot = 0; slot < profileArtSlots; slot++) {
    const art = p.art.find((a) => a.slot === slot);
    if (!art && !edit) continue;
    const card = document.createElement("div");
    card.className = "profileArtCard" + (art ? "" : " empty");
    if (art) {
      const picture = document.createElement("img");
      picture.src = art.picture;
      picture.alt = art.title || "A drawing";
      picture.loading = "lazy";
      const name = document.createElement("span");
      name.textContent = art.title || "Untitled";
      card.append(picture, name);
    }
    if (edit) {
      const pick = document.createElement("button");
      pick.className = "profileArtPick";
      setIconLabel(pick, art ? "rotate-ccw" : "plus", art ? "Change" : "Add a drawing");
      pick.addEventListener("click", () => pickProfileArt(slot));
      card.appendChild(pick);
      if (art) {
        const remove = document.createElement("button");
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
  if (!grid.childElementCount) {
    const none = document.createElement("p");
    none.className = "profileNone";
    none.textContent = mine ? "Show off up to 3 of your drawings: press Edit profile." : "";
    if (none.textContent) grid.appendChild(none);
  }
}

// Pick one of your own drawings for a place
async function pickProfileArt(slot) {
  const list = document.getElementById("profileArtList");
  const message = document.getElementById("profileMessage");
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
        const small = await profileArtPicture(d.picture);
        await Server.setProfileArt(slot, d.id, String(d.title || "").slice(0, 60), small);
        profileShowing.art = profileShowing.art.filter((a) => a.slot !== slot);
        profileShowing.art.push({ slot, drawing_id: d.id, title: String(d.title || "").slice(0, 60), picture: small });
        list.hidden = true;
        message.textContent = "";
        showProfileArt(true);
      } catch (problem) {
        message.textContent = /profile_art/.test(String(problem && problem.message))
          ? "Best art needs the server's update 17 first (supabase/updates/update-17-profiles.sql)."
          : friendlyError(problem);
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
    document.getElementById("profileMessage").textContent = friendlyError(problem);
    return;
  }
  profileShowing.art = profileShowing.art.filter((a) => a.slot !== slot);
  showProfileArt(true);
}

// ----- Your words -----
function showProfileBioCount() {
  const box = document.getElementById("profileBioInput");
  document.getElementById("profileBioCount").textContent = box.value.length + " / " + profileBioMost;
}
document.getElementById("profileBioInput").addEventListener("input", showProfileBioCount);
document.getElementById("profileBioForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  const box = document.getElementById("profileBioInput");
  const message = document.getElementById("profileMessage");
  const words = box.value.trim().slice(0, profileBioMost);
  const button = document.getElementById("profileBioSave");
  button.disabled = true;
  try {
    await Server.setBio(words);
    profileShowing.person.bio = words;
    message.textContent = "Saved.";
  } catch (problem) {
    message.textContent = /bio/.test(String(problem && problem.message))
      ? "Your words need the server's update 17 first (supabase/updates/update-17-profiles.sql)."
      : friendlyError(problem);
  }
  button.disabled = false;
});
