// Sharing drawings with friends

// ===== Sharing drawings with friends =====
// Share: the owner picks friends. They get a message in your chat with
// Accept and Decline (and it's in their Notifications). Once they say
// yes, you can draw it together.
let sharingId = null; // the drawing the Share panel is for
let sharingTitle = ""; // (its name, for the message)
let sharingKind = "drawing"; // (or "maker": a game to build together)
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
  sharingTitle = drawing.title;
  sharingKind = drawing.kind || "drawing";
  document.getElementById("shareTitle").textContent =
    'Share "' + drawing.title + '"';
  document.getElementById("shareSubmit").style.display = mine ? "" : "none";
  document.getElementById("shareIntro").textContent = mine
    ? "Tick friends to draw this together. They'll get a message from you to say yes to."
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
    // A message in your chat with each of them (with Accept and Decline
    // for them; it also reaches them as a notification)
    const title = sharingTitle;
    for (const id of ids) {
      try {
        const chatId = await Server.startDirectChat(id);
        await Server.sendMessage(chatId, sharingKind === "maker" ? "🧩 " + currentUser.displayName + ' wants to build "' + title + '" with you!' : "🎨 " + currentUser.displayName + ' wants to draw "' + title + '" with you!');
      } catch (problem) {
        // (no chat with them, or full: they still see it in Notifications)
      }
    }
    soon(refreshChats);
    await openShareDialog(sharingId);
    message.style.color = "#1a7f37";
    message.textContent = "Sent! They'll get a message to say yes to (and it's in their Notifications).";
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

// ----- Drawings shared with you -----
// (They used to be in an Inbox on the home page. Now they come as a
// message in your chat with that friend, a pop-up, and in Notifications,
// each with Accept and Decline: notices.js)
async function refreshInbox() {
  if (currentUser === null) return;
  let invites;
  try {
    invites = await Server.myInbox();
  } catch (problem) {
    return;
  }
  gotShareInvites(invites); // (notices.js)
}
