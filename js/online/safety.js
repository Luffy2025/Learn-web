// Safety (update 15)
//
// When 5 different people report the same person, the database stops
// them sending messages, friend requests and calls: for 7 days the first
// time, and until the admin unblocks them after that. Then:
//   * the admin (the first account on Sunrise) gets an alert: a pop-up
//     when they log in, and Account -> Safety, with copies of the reports
//     and an Unblock button
//   * the person who's blocked sees a note in their chats saying why

let safetyAdmin = false; // are you the admin? (the moderator: moderator.js)
let safetyFreshAlerts = 0; // alerts the admin hasn't seen yet
let myBlock = null; // { until, times } if you can't send messages right now

// After logging in (accounts.js)
async function checkSafety() {
  safetyAdmin = false;
  myBlock = null;
  try {
    safetyAdmin = await Server.amIAdmin();
    const block = await Server.myRestriction();
    if (block && (block.until === null || new Date(block.until) > new Date())) myBlock = block;
  } catch (problem) {
    return; // (the server doesn't have update 15 yet: nothing to show)
  }
  showBlockedNote();
  showSafetyButton();
  showMyWarnings(); // a warning from the moderator? (moderator.js)
  if (safetyAdmin) {
    let alerts = [];
    try {
      alerts = await Server.adminAlerts();
    } catch (problem) {
      return;
    }
    const fresh = alerts.filter((a) => !a.seen);
    safetyFreshAlerts = fresh.length;
    // (the red number: new alerts, and reports still to do: moderator.js)
    showSafetyButton(fresh.length + (await modReportsToDo()));
    if (fresh.length) showSafetyPopup(fresh);
  }
}

// ----- For the person who's blocked -----
function blockedWords() {
  if (!myBlock) return "";
  if (myBlock.until === null) return "You can't send messages: several people reported you. The person who runs Sunrise can let you again.";
  return "You can't send messages until " + new Date(myBlock.until).toLocaleDateString([], { day: "numeric", month: "short" }) + ": several people reported you.";
}
function showBlockedNote() {
  let note = document.getElementById("blockedNote");
  if (!myBlock) {
    if (note) note.remove();
    return;
  }
  if (!note) {
    note = document.createElement("div");
    note.id = "blockedNote";
    note.setAttribute("role", "status");
    const form = document.getElementById("messageForm");
    form.parentElement.insertBefore(note, form);
  }
  setIconLabel(note, "ban", blockedWords());
}

// ----- For the admin -----
// A red number on Account (and the Safety section in the Account window)
function showSafetyButton(unseen) {
  const section = document.getElementById("safetySection");
  if (section) section.style.display = safetyAdmin ? "" : "none";
  for (const button of document.querySelectorAll('button[onclick^="openAccountDialog"]')) {
    let dot = button.querySelector(".safetyDot");
    if (safetyAdmin && unseen) {
      if (!dot) {
        dot = document.createElement("span");
        dot.className = "safetyDot";
        button.appendChild(dot);
      }
      dot.textContent = unseen;
    } else if (dot) dot.remove();
  }
}
function showSafetyPopup(fresh) {
  closeSafetyPopup();
  const box = document.createElement("div");
  box.id = "safetyPopup";
  box.setAttribute("role", "alertdialog");
  const title = document.createElement("b");
  setIconLabel(title, "shield-alert", "Safety");
  const words = document.createElement("p");
  words.textContent =
    fresh.length === 1
      ? "Sunrise stopped someone sending messages: several people reported them."
      : "Sunrise stopped " + fresh.length + " people sending messages: several people reported them.";
  const buttons = document.createElement("div");
  buttons.className = "invitePopupButtons";
  const later = document.createElement("button");
  later.textContent = "Later";
  later.addEventListener("click", closeSafetyPopup);
  const see = document.createElement("button");
  see.className = "inviteYes";
  see.id = "safetySeeButton";
  setIconLabel(see, "eye", "See what happened");
  see.addEventListener("click", function () {
    closeSafetyPopup();
    openSafety();
  });
  buttons.append(later, see);
  box.append(title, words, buttons);
  document.body.appendChild(box);
}
function closeSafetyPopup() {
  const box = document.getElementById("safetyPopup");
  if (box) box.remove();
}

const reasonWords = {
  bullying: "Bullying or being mean",
  inappropriate: "Rude or not OK for Sunrise",
  spam: "Spam",
  pretending: "Pretending to be someone else",
  other: "Something else",
};
// The Safety window: every alert, newest first, with Unblock
async function openSafety() {
  const account = document.getElementById("accountDialog");
  if (account && account.open) account.close();
  let dialog = document.getElementById("safetyDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "safetyDialog";
    dialog.innerHTML =
      '<div class="safetyTop"><h3></h3><button type="button" class="safetyClose" aria-label="Close"></button></div>' +
      '<p class="safetyWords">When 5 different people report the same person, Sunrise stops them sending messages, friend requests and calls: for 7 days the first time, and until you unblock them after that. Only you see this.</p>' +
      '<div id="safetyList"></div>';
    setIconLabel(dialog.querySelector("h3"), "shield-alert", "Safety");
    setIconLabel(dialog.querySelector(".safetyClose"), "x");
    dialog.querySelector(".safetyClose").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector("#safetyList");
  list.textContent = "Loading…";
  if (!dialog.open) dialog.showModal();
  let alerts, blocks;
  try {
    [alerts, blocks] = await Promise.all([Server.adminAlerts(), Server.adminRestrictions()]);
  } catch (problem) {
    list.textContent = friendlyError(problem);
    return;
  }
  await learnPeople(alerts.map((a) => a.user_id).filter(Boolean)).catch(function () {});
  list.textContent = "";
  if (alerts.length === 0) list.textContent = "Nothing yet. Nobody has been reported by 5 people.";
  for (const alert of alerts) {
    const card = document.createElement("div");
    card.className = "safetyAlert" + (alert.seen ? "" : " fresh");
    const top = document.createElement("div");
    top.className = "safetyWho";
    top.appendChild(avatarElement(alert.user_id, 36));
    const who = document.createElement("div");
    const name = document.createElement("b");
    name.textContent = nameOf(alert.user_id, "Someone (account deleted)");
    const when = document.createElement("small");
    when.textContent =
      new Date(alert.created_at).toLocaleDateString([], { day: "numeric", month: "short" }) +
      " · " + (alert.times === 1 ? "1st time" : alert.times === 2 ? "2nd time" : alert.times + "th time");
    who.append(name, when);
    top.appendChild(who);
    // Blocked now? Until when?
    const block = blocks.find((b) => b.user_id === alert.user_id);
    const blockedNow = block && (block.until === null || new Date(block.until) > new Date());
    const status = document.createElement("span");
    status.className = "safetyStatus" + (blockedNow ? " on" : "");
    status.textContent = !blockedNow
      ? "Can message again"
      : block.until === null
        ? "Blocked until you unblock them"
        : "Blocked until " + new Date(block.until).toLocaleDateString([], { day: "numeric", month: "short" });
    top.appendChild(status);
    card.appendChild(top);
    // What people said (and the messages they reported)
    const reports = document.createElement("ul");
    reports.className = "safetyReports";
    for (const r of alert.reports || []) {
      const li = document.createElement("li");
      const why = document.createElement("b");
      why.textContent = reasonWords[r.reason] || r.reason;
      li.appendChild(why);
      if (r.by) li.append(document.createTextNode(" · from " + r.by));
      if (r.details) {
        const d = document.createElement("div");
        d.textContent = r.details;
        li.appendChild(d);
      }
      if (r.message || r.file) {
        const q = document.createElement("blockquote");
        q.textContent = r.message || "(a photo or video)";
        li.appendChild(q);
      }
      reports.appendChild(li);
    }
    card.appendChild(reports);
    if (blockedNow) {
      const unblock = document.createElement("button");
      unblock.className = "safetyUnblock";
      setIconLabel(unblock, "lock-open", "Unblock now");
      unblock.addEventListener("click", async function () {
        if (!(await askYesNo("Let " + nameOf(alert.user_id, "them") + " send messages again?", { words: "If 5 people report them again, they'll be blocked until you unblock them.", yes: "Unblock" }))) return;
        try {
          await Server.adminUnblock(alert.user_id);
        } catch (problem) {
          tellUser("Couldn't unblock them", { words: friendlyError(problem) });
          return;
        }
        openSafety();
      });
      card.appendChild(unblock);
    }
    list.appendChild(card);
  }
  // Seen now: no more pop-up or red number for these
  if (alerts.some((a) => !a.seen)) {
    Server.adminAlertsSeen().catch(function () {});
    safetyFreshAlerts = 0;
    showSafetyButton(modReports.filter((r) => !r.handled).length); // (reports still to do: moderator.js)
  }
}
