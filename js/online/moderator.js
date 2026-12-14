// The moderator page (update 20)
//
// The moderator is the admin: the person who runs Sunrise (the first
// account made on it, the owner). Account → Safety → Reports opens it.
// Every report from the last 3 days (reports are deleted after that), to
// do first. For each one you can:
//   * Dealt with: tick it off (or put it back on the to-do list)
//   * Warn: send them a note. They see it the next time they open Sunrise
//   * Block: stop them sending messages, friend requests and calls, for
//     1 day, 7 days, or until you unblock them
//   * Unblock: let them again
// Nobody but you sees this, and nobody is told who reported them.
// (Automatic blocks, after 5 people report someone, are in Safety alerts:
// safety.js)

let modReports = []; // the reports (newest first, to do first)
let modShowing = "todo"; // "todo", "done" or "all"
let modBlocks = []; // who's blocked: [{ user_id, until }]

// How many are still to do (for the red number on Me: safety.js)
async function modReportsToDo() {
  if (!safetyAdmin || !Server.modReports) return 0;
  try {
    modReports = await Server.modReports();
  } catch (problem) {
    return 0; // (no update 20 on the server yet)
  }
  return modReports.filter((r) => !r.handled).length;
}

async function openModerator() {
  const account = document.getElementById("accountDialog");
  if (account && account.open) account.close();
  let dialog = document.getElementById("modDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "modDialog";
    dialog.setAttribute("aria-labelledby", "modTitle");
    dialog.innerHTML =
      '<div class="safetyTop"><h3 id="modTitle"></h3><button type="button" class="safetyClose" aria-label="Close" title="Close"></button></div>' +
      '<p class="safetyWords">Reports from the last 3 days (they\'re deleted after that). Only you see this, and nobody is told who reported them.</p>' +
      '<div class="modTabs" role="tablist">' +
      '<button type="button" data-show="todo" role="tab">To do</button>' +
      '<button type="button" data-show="done" role="tab">Dealt with</button>' +
      '<button type="button" data-show="all" role="tab">All</button></div>' +
      '<p id="modNote" role="status"></p>' +
      '<div id="modList"></div>';
    setIconLabel(dialog.querySelector("h3"), "shield-alert", "Reports");
    setIconLabel(dialog.querySelector(".safetyClose"), "x");
    dialog.querySelector(".safetyClose").addEventListener("click", () => dialog.close());
    for (const tab of dialog.querySelectorAll(".modTabs button"))
      tab.addEventListener("click", function () {
        modShowing = tab.dataset.show;
        showModReports();
      });
    document.body.appendChild(dialog);
  }
  if (!dialog.open) dialog.showModal();
  await loadModReports();
}

async function loadModReports() {
  const note = document.getElementById("modNote");
  note.textContent = "Loading…";
  try {
    [modReports, modBlocks] = await Promise.all([Server.modReports(), Server.adminRestrictions()]);
  } catch (problem) {
    note.textContent = /mod_reports/.test(String(problem && problem.message))
      ? "The moderator page needs the server's update 20 (supabase/updates/update-20-polls-pins-contests-moderator.sql)."
      : friendlyError(problem);
    return;
  }
  const people = new Set();
  for (const r of modReports) {
    if (r.reported_user) people.add(r.reported_user);
    if (r.reporter) people.add(r.reporter);
  }
  await learnPeople([...people]).catch(function () {});
  note.textContent = "";
  showModReports();
  showSafetyButton(safetyFreshAlerts + modReports.filter((r) => !r.handled).length); // (the red number on Me)
}

function blockOf(person) {
  const block = modBlocks.find((b) => b.user_id === person);
  return block && (block.until === null || new Date(block.until) > new Date()) ? block : null;
}

function showModReports() {
  const dialog = document.getElementById("modDialog");
  if (!dialog) return;
  for (const tab of dialog.querySelectorAll(".modTabs button")) {
    const on = tab.dataset.show === modShowing;
    tab.classList.toggle("on", on);
    tab.setAttribute("aria-selected", String(on));
  }
  const todo = modReports.filter((r) => !r.handled).length;
  dialog.querySelector('.modTabs [data-show="todo"]').textContent = "To do" + (todo ? " (" + todo + ")" : "");
  const list = dialog.querySelector("#modList");
  list.textContent = "";
  const showing = modReports.filter((r) => (modShowing === "todo" ? !r.handled : modShowing === "done" ? r.handled : true));
  if (!showing.length) {
    const none = document.createElement("p");
    none.className = "modNone";
    none.textContent = modShowing === "todo" ? "Nothing to do. Nobody needs looking at right now." : "No reports here.";
    list.appendChild(none);
  }
  for (const r of showing) list.appendChild(modReportCard(r));
}

function modReportCard(r) {
  const card = document.createElement("div");
  card.className = "safetyAlert modReport" + (r.handled ? "" : " fresh");
  card.dataset.report = r.id;
  // Who was reported, and whether they're blocked now
  const top = document.createElement("div");
  top.className = "safetyWho";
  const face = r.reported_user ? profileLink(avatarElement(r.reported_user, 36), r.reported_user) : avatarElement(null, 36);
  top.appendChild(face);
  const who = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = r.reported_user ? nameOf(r.reported_user, "Someone") : "Someone (account deleted)";
  const when = document.createElement("small");
  when.textContent = agoWords(r.created_at) + " · from " + (r.reporter ? nameOf(r.reporter, "someone") : "someone (account deleted)");
  who.append(name, when);
  top.appendChild(who);
  const block = r.reported_user ? blockOf(r.reported_user) : null;
  const status = document.createElement("span");
  status.className = "safetyStatus" + (block ? " on" : "");
  status.textContent = block
    ? block.until === null
      ? "Blocked until you unblock them"
      : "Blocked until " + new Date(block.until).toLocaleDateString([], { day: "numeric", month: "short" })
    : r.handled
      ? "Dealt with"
      : "To do";
  top.appendChild(status);
  card.appendChild(top);
  // What they said
  const what = document.createElement("ul");
  what.className = "safetyReports";
  const li = document.createElement("li");
  const why = document.createElement("b");
  why.textContent = reasonWords[r.reason] || r.reason; // (safety.js)
  li.appendChild(why);
  if (r.details) {
    const d = document.createElement("div");
    d.textContent = r.details;
    li.appendChild(d);
  }
  if (r.message_text || r.message_file) {
    const q = document.createElement("blockquote");
    q.textContent = r.message_text || "(a photo or video)";
    li.appendChild(q);
  } else if (!r.message_id) {
    const d = document.createElement("small");
    d.className = "modAbout";
    d.textContent = "(about them, not one message)";
    li.appendChild(d);
  }
  what.appendChild(li);
  card.appendChild(what);
  // What you can do
  const buttons = document.createElement("div");
  buttons.className = "modButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "modDone";
  setIconLabel(done, r.handled ? "rotate-ccw" : "circle-check", r.handled ? "Back to to do" : "Dealt with");
  done.addEventListener("click", () => modSetHandled(r, !r.handled));
  buttons.appendChild(done);
  if (r.reported_user) {
    const warn = document.createElement("button");
    warn.type = "button";
    warn.className = "modWarn";
    setIconLabel(warn, "megaphone", "Warn");
    warn.addEventListener("click", () => modWarn(r));
    buttons.appendChild(warn);
    if (block) {
      const unblock = document.createElement("button");
      unblock.type = "button";
      unblock.className = "modUnblock";
      setIconLabel(unblock, "lock-open", "Unblock");
      unblock.addEventListener("click", () => modUnblock(r));
      buttons.appendChild(unblock);
    } else {
      const stop = document.createElement("button");
      stop.type = "button";
      stop.className = "modBlock";
      setIconLabel(stop, "ban", "Block…");
      stop.addEventListener("click", function () {
        showMenu(stop, [
          { icon: "clock", label: "For 1 day", action: () => modBlock(r, 1) },
          { icon: "calendar", label: "For 7 days", action: () => modBlock(r, 7) },
          { icon: "ban", label: "Until I unblock them", red: true, action: () => modBlock(r, null) },
        ]);
      });
      buttons.appendChild(stop);
    }
  }
  card.appendChild(buttons);
  return card;
}

async function modSetHandled(r, done) {
  try {
    await Server.modHandled(r.id, done);
  } catch (problem) {
    document.getElementById("modNote").textContent = friendlyError(problem);
    return;
  }
  r.handled = done;
  showModReports();
  showSafetyButton(safetyFreshAlerts + modReports.filter((x) => !x.handled).length);
}

async function modWarn(r) {
  const words = await askText("Warn " + nameOf(r.reported_user, "them") + "?", {
    words: "They'll see this the next time they open Sunrise, from \"the person who runs Sunrise\". They're not told who reported them.",
    value: "Please be kind to everyone on Sunrise. If it happens again, you'll be stopped from sending messages.",
    most: 300,
    lines: 3,
    yes: "Send warning",
  });
  if (words === null || words === undefined || !String(words).trim()) return;
  try {
    await Server.modWarn(r.reported_user, String(words).trim().slice(0, 300));
  } catch (problem) {
    document.getElementById("modNote").textContent = friendlyError(problem);
    return;
  }
  document.getElementById("modNote").textContent = "Warning sent to " + nameOf(r.reported_user, "them") + ".";
  if (!r.handled) await modSetHandled(r, true);
}

async function modBlock(r, days) {
  const name = nameOf(r.reported_user, "them");
  const sure = await askYesNo("Block " + name + (days ? " for " + (days === 1 ? "1 day" : days + " days") : " until you unblock them") + "?", {
    words: "They can't send messages, friend requests or calls until then. They see a note saying several people reported them.",
    yes: "Block",
    danger: true,
  });
  if (!sure) return;
  try {
    await Server.modBlock(r.reported_user, days);
  } catch (problem) {
    document.getElementById("modNote").textContent = friendlyError(problem);
    return;
  }
  if (!r.handled) {
    try {
      await Server.modHandled(r.id, true);
    } catch (problem) {
      // (it's blocked anyway)
    }
  }
  await loadModReports();
  document.getElementById("modNote").textContent = name + " is blocked.";
}

async function modUnblock(r) {
  const name = nameOf(r.reported_user, "them");
  if (!(await askYesNo("Let " + name + " send messages again?", { yes: "Unblock" }))) return;
  try {
    await Server.adminUnblock(r.reported_user);
  } catch (problem) {
    document.getElementById("modNote").textContent = friendlyError(problem);
    return;
  }
  await loadModReports();
  document.getElementById("modNote").textContent = name + " can send messages again.";
}

// ----- For everyone: a warning from the moderator -----
// (after logging in: safety.js checkSafety)
async function showMyWarnings() {
  if (!Server.myWarnings) return;
  let warnings;
  try {
    warnings = await Server.myWarnings();
  } catch (problem) {
    return; // (no update 20 yet)
  }
  if (!warnings.length) return;
  const newest = warnings[0];
  await tellUser("A message from the person who runs Sunrise", {
    words: newest.words + (warnings.length > 1 ? " (" + warnings.length + " warnings)" : ""),
  });
  Server.warningsSeen().catch(function () {});
}
