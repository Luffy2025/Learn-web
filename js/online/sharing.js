// Sharing drawings with friends

// ===== Sharing drawings with friends =====
// 📤 Share: the owner picks friends. They get it in their 📥 Inbox
// (on their home page). Once they say yes, you can draw it together.
let sharingId = null; // the drawing the Share panel is for
async function openShareDialog(drawingId) {
  if (!drawingId) return;
  sharingId = drawingId;
  const dialog = document.getElementById("shareDialog");
  const list = document.getElementById("shareFriends");
  const message = document.getElementById("shareMessage");
  message.textContent = "";
  list.textContent = "Loading…";
  dialog.showModal();
  let drawing;
  let members;
  try {
    drawing = await Server.getDrawing(drawingId);
    members = await Server.drawingMembers(drawingId);
  } catch (problem) {
    list.textContent = friendlyError(problem);
    return;
  }
  if (!drawing) {
    list.textContent = "This drawing isn't saved yet. Try again in a moment.";
    return;
  }
  await learnPeople(
    members
      .map(function (m) {
        return m.user_id;
      })
      .concat([drawing.owner]),
  );
  const mine = drawing.owner === currentUser.id;
  document.getElementById("shareTitle").textContent =
    'Share "' + drawing.title + '"';
  document.getElementById("shareSubmit").style.display = mine ? "" : "none";
  document.getElementById("shareIntro").textContent = mine
    ? "Tick friends to draw this together. They'll get it in their Inbox."
    : "Shared with you by " +
      nameOf(drawing.owner) +
      ". Only they can share it with more people.";
  list.innerHTML = "";

  // Everyone it's shared with already
  const statusOf = {};
  for (const m of members) statusOf[m.user_id] = m.status;
  for (const m of members) {
    if (m.user_id === currentUser.id) continue;
    const row = personLine(
      m.user_id,
      nameOf(m.user_id),
      (people[m.user_id] && people[m.user_id].username) || "",
    );
    const state = document.createElement("span");
    state.style.cssText = "color: #777; font-size: 12px";
    if (m.status === "accepted") setIconLabel(state, "check", "Shared");
    else setIconLabel(state, "hourglass", "Waiting for them");
    row.appendChild(state);
    if (mine)
      row.appendChild(
        smallButton(
          "Stop sharing",
          async function () {
            try {
              await Server.removeDrawingMember(drawingId, m.user_id);
            } catch (problem) {
              message.textContent = friendlyError(problem);
              return;
            }
            openShareDialog(drawingId); // show the new list
          },
          true,
        ),
      );
    list.appendChild(row);
  }
  if (!mine) {
    // The owner too, and a way to leave
    list.insertBefore(
      personLine(drawing.owner, nameOf(drawing.owner), (people[drawing.owner] || {}).username || ""),
      list.firstChild,
    );
    const leave = smallButton(
      "Leave this drawing",
      function () {
        leaveDrawing(drawingId);
      },
      true,
    );
    leave.style.marginTop = "10px";
    list.appendChild(leave);
    return;
  }

  // Friends it isn't shared with yet: a tick box each
  const notYet = friends.filter(function (f) {
    return f.state === "friends" && !statusOf[f.id];
  });
  if (notYet.length > 0) list.appendChild(sectionTitle("Your friends"));
  for (const f of notYet) {
    const label = document.createElement("label");
    label.style.cssText =
      "display: flex; align-items: center; gap: 6px; padding: 3px 0";
    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.value = f.id;
    label.appendChild(tick);
    label.appendChild(avatarElement(f.id, 20));
    label.appendChild(document.createTextNode(nameOf(f.id, f.display_name)));
    list.appendChild(label);
  }
  if (notYet.length === 0 && members.length === 0)
    list.textContent =
      "Add some friends first (in the Friends tab of the chat panel).";
}

document
  .getElementById("shareForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const message = document.getElementById("shareMessage");
    const ids = Array.from(
      document.querySelectorAll("#shareFriends input:checked"),
      function (tick) {
        return tick.value;
      },
    );
    if (ids.length === 0) {
      message.style.color = "#cc0000";
      message.textContent = "Tick at least one friend.";
      return;
    }
    // Make sure the latest version is saved before they open it
    if (currentDrawing && currentDrawing.id === sharingId) await saveNow();
    try {
      await Server.shareDrawing(sharingId, ids);
    } catch (problem) {
      message.style.color = "#cc0000";
      message.textContent = friendlyError(problem);
      return;
    }
    await openShareDialog(sharingId);
    message.style.color = "#1a7f37";
    message.textContent =
      "Sent! They'll see it in their Inbox on the home page.";
  });

// Leave a drawing someone shared with you
async function leaveDrawing(drawingId) {
  if (
    !(await askYesNo("Leave this drawing?", {
      words: "It goes from your drawings. The owner can share it with you again.",
      yes: "Leave",
      danger: true,
    }))
  )
    return;
  try {
    await Server.removeDrawingMember(drawingId, currentUser.id);
  } catch (problem) {
    document.getElementById("shareMessage").textContent =
      friendlyError(problem);
    return;
  }
  document.getElementById("shareDialog").close();
  if (currentDrawing && currentDrawing.id === drawingId) {
    stopLive();
    currentDrawing = null;
    await showHome();
  } else {
    await refreshDrawingList();
  }
}

// ----- 📥 Inbox (on the home page) -----
async function refreshInbox() {
  if (currentUser === null) return;
  let invites;
  try {
    invites = await Server.myInbox();
  } catch (problem) {
    return;
  }
  await learnPeople(
    invites.map(function (i) {
      return i.from_id;
    }),
  );
  const list = document.getElementById("inboxList");
  list.innerHTML = "";
  document.getElementById("inboxBox").style.display =
    invites.length > 0 ? "" : "none";
  document.getElementById("inboxBadge").textContent = invites.length || "";
  await thumbnailAddresses(null, invites); // (the small pictures, see files.js)
  for (const invite of invites) {
    const card = document.createElement("div");
    card.style.cssText =
      "display: flex; flex-wrap: wrap; align-items: center; gap: 10px; background: white; border: 1px solid #ccc; border-radius: 8px; padding: 8px";
    const picture = document.createElement("img");
    picture.alt = "";
    if (safePicture(invite.picture)) picture.src = invite.picture;
    picture.style.cssText =
      "width: 80px; height: 56px; object-fit: contain; background: #eee; border-radius: 4px";
    card.appendChild(picture);
    if (invite.from_id) card.appendChild(avatarElement(invite.from_id, 28));
    const words = document.createElement("div");
    words.style.cssText = "flex: 1; min-width: 160px";
    const who = document.createElement("b");
    who.textContent = nameOf(invite.from_id, invite.from_name || "Someone");
    words.appendChild(who);
    words.appendChild(
      document.createTextNode(' wants to draw "' + invite.title + '" with you.'),
    );
    card.appendChild(words);
    const answer = async function (yes) {
      try {
        await Server.answerShare(invite.drawing_id, yes);
      } catch (problem) {
        document.getElementById("homeMessage").textContent =
          friendlyError(problem);
        refreshInbox();
        return;
      }
      refreshInbox();
      refreshDrawingList();
      // Said yes: open the drawing straight away
      if (yes) await openSavedDrawing(invite.drawing_id);
    };
    card.appendChild(
      smallButton(
        "Accept",
        function () {
          answer(true);
        },
        false,
        "check",
      ),
    );
    card.appendChild(
      smallButton("Decline", function () {
        answer(false);
      }),
    );
    list.appendChild(card);
  }
}
