// Family view (update 23)
//
// A parent or guardian links with a child's account, so they can see how
// long the child uses Sunrise each day and who their friends are, and set
// the child's break reminder and quiet hours. They can't read messages or
// see drawings.
//   * The child: Me → Account → Family view → Make a code (6 letters,
//     for a day). The grown-up types it on their own Sunrise account.
//   * Only the grown-up can unlink. The child always sees that it's on,
//     and who with.
//   * Time on Sunrise is only kept for someone who's linked as a child
//     (minutes each day, for 14 days).
// The product owner chose: a code from the child, and only the parent
// can unlink.

let familyLinks = []; // my_family(): [{ parent, child, created_at }]
let familyRules = null; // the rules a grown-up set for you (or null)
let usageMs = 0; // time on screen not sent yet (as a child)

function myGrownUps() {
  return familyLinks.filter((l) => l.child === currentUser.id).map((l) => l.parent);
}
function myChildren() {
  return familyLinks.filter((l) => l.parent === currentUser.id).map((l) => l.child);
}

// After logging in
async function loadFamily() {
  familyLinks = [];
  familyRules = null;
  if (!currentUser || !Server.myFamily) return;
  try {
    familyLinks = await Server.myFamily();
    if (myGrownUps().length) familyRules = await Server.myFamilyRules();
  } catch (problem) {
    return; // (no update 23 yet)
  }
  await learnPeople(familyLinks.flatMap((l) => [l.parent, l.child])).catch(function () {});
  shareQuietHours(lookNow()); // (the alerts helper knows the family's quiet hours)
  showFamily();
}

// Your settings, with the rules your grown-up set on top (settings.js and
// breaks.js use this; your own settings stay as they are underneath)
function familyLook(look) {
  if (!familyRules) return look;
  const out = Object.assign({}, look);
  if (familyRules.break_after !== null && familyRules.break_after !== undefined) out.breakAfter = familyRules.break_after;
  if (familyRules.quiet !== null && familyRules.quiet !== undefined) {
    out.quiet = familyRules.quiet;
    if (familyRules.quiet_from) out.quietFrom = familyRules.quiet_from;
    if (familyRules.quiet_to) out.quietTo = familyRules.quiet_to;
  }
  return out;
}
function familySets(what) {
  if (!familyRules) return false;
  return what === "breaks" ? familyRules.break_after !== null && familyRules.break_after !== undefined : familyRules.quiet !== null && familyRules.quiet !== undefined;
}

// Time on Sunrise (only for a child): breaks.js counts it; every few
// minutes it's added to today
function countFamilyTime(ms) {
  if (!myGrownUps().length) return;
  usageMs += ms;
  if (usageMs >= 5 * 60000) sendFamilyTime();
}
async function sendFamilyTime() {
  const minutes = Math.min(15, Math.floor(usageMs / 60000));
  if (minutes < 1 || !Server.addUsage) return;
  usageMs -= minutes * 60000;
  try {
    await Server.addUsage(dayKey(), minutes); // (fun.js dayKey: your own date)
  } catch (problem) {
    usageMs += minutes * 60000; // (try again later)
  }
}
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden" && usageMs >= 60000) sendFamilyTime();
});

// ----- Me → Account → Family view -----
function showFamily() {
  const pane = document.getElementById("accountPaneAccount");
  if (!pane || !currentUser) return;
  let box = document.getElementById("familySection");
  if (!box) {
    box = document.createElement("div");
    box.id = "familySection";
    pane.appendChild(box);
  }
  box.textContent = "";
  const title = document.createElement("b");
  setIconLabel(title, "users-round", "Family view");
  box.appendChild(title);
  const grownUps = myGrownUps();
  const children = myChildren();
  // You're linked as a child: say so (always), and the rules
  if (grownUps.length) {
    const on = document.createElement("p");
    on.className = "familyOn";
    on.id = "familyOn";
    on.textContent =
      "Family view is on with " + grownUps.map((id) => nameOf(id)).join(" and ") +
      ". They can see how long you use Sunrise each day and who your friends are, and set your break reminder and quiet hours. They can't read your messages or see your drawings. Only they can turn it off.";
    box.appendChild(on);
    if (familyRules) {
      const rules = document.createElement("p");
      rules.className = "familyWords";
      const parts = [];
      if (familySets("breaks")) parts.push("break reminder: " + (familyRules.break_after ? (familyRules.break_after === 60 ? "1 hour" : familyRules.break_after === 120 ? "2 hours" : familyRules.break_after + " minutes") : "off"));
      if (familySets("quiet")) parts.push("quiet hours: " + (familyRules.quiet ? showQuietTime(familyRules.quiet_from || "21:00") + " to " + showQuietTime(familyRules.quiet_to || "07:00") : "off"));
      rules.textContent = parts.length ? "Set by your family: " + parts.join(", ") + "." : "";
      box.appendChild(rules);
    }
  }
  // Link a grown-up (a child makes a code)
  if (grownUps.length < 2) {
    const words = document.createElement("p");
    words.className = "familyWords";
    words.textContent = grownUps.length
      ? "Another grown-up can link too (2 at most):"
      : "For a parent or guardian: they see how long you use Sunrise and who your friends are, and can set your break reminder and quiet hours. Make a code, and they type it on their own Sunrise account.";
    const make = document.createElement("button");
    make.type = "button";
    make.id = "familyMakeCode";
    setIconLabel(make, "lock-keyhole", "Make a code for a grown-up");
    const code = document.createElement("p");
    code.className = "familyCode";
    code.id = "familyCode";
    make.addEventListener("click", async function () {
      make.disabled = true;
      try {
        const made = await Server.makeFamilyCode();
        code.textContent = "";
        const big = document.createElement("b");
        big.textContent = made;
        code.append(big, document.createTextNode(" Tell your grown-up this code. It works for a day."));
      } catch (problem) {
        code.textContent = /make_family_code/.test(String(problem && problem.message)) ? "Family view needs the server's update 23 first." : friendlyError(problem);
      }
      make.disabled = false;
    });
    box.append(words, make, code);
  }
  // You're a grown-up: link a child, and your children
  const link = document.createElement("form");
  link.id = "familyLinkForm";
  link.className = "familyLink";
  link.noValidate = true;
  const label = document.createElement("label");
  label.htmlFor = "familyCodeInput";
  label.textContent = children.length ? "Link another child: type their code" : "A grown-up? Link a child: type the code from their account";
  const input = document.createElement("input");
  input.id = "familyCodeInput";
  input.className = "loginInput";
  input.maxLength = 6;
  input.autocomplete = "off";
  input.placeholder = "ABC234";
  const go = document.createElement("button");
  go.type = "submit";
  go.id = "familyLink";
  setIconLabel(go, "link", "Link");
  const note = document.createElement("p");
  note.className = "familyWords";
  note.id = "familyNote";
  note.setAttribute("role", "status");
  link.append(label, input, go, note);
  link.addEventListener("submit", async function (event) {
    event.preventDefault();
    const typed = input.value.trim();
    if (!typed) return;
    go.disabled = true;
    try {
      await Server.linkChild(typed);
    } catch (problem) {
      note.textContent = friendlyError(problem);
      go.disabled = false;
      return;
    }
    await loadFamily();
    const after = document.getElementById("familyNote");
    if (after) after.textContent = "Linked!";
  });
  box.appendChild(link);
  for (const child of children) box.appendChild(familyChildCard(child));
}

// One child: their time this week, their friends, their rules, Unlink
function familyChildCard(child) {
  const card = document.createElement("div");
  card.className = "familyChild";
  card.dataset.child = child;
  const top = document.createElement("div");
  top.className = "safetyWho";
  top.appendChild(avatarElement(child, 36));
  const name = document.createElement("b");
  name.textContent = nameOf(child);
  top.appendChild(name);
  card.appendChild(top);
  const body = document.createElement("div");
  body.textContent = "Loading…";
  card.appendChild(body);
  Server.familyChild(child).then(
    (view) => fillFamilyChild(body, child, view || {}),
    (problem) => (body.textContent = friendlyError(problem)),
  );
  return card;
}
function fillFamilyChild(body, child, view) {
  body.textContent = "";
  // The last 7 days: a bar for each
  const heading = document.createElement("small");
  heading.className = "familyHeading";
  heading.textContent = "Time on Sunrise, the last 7 days";
  const bars = document.createElement("div");
  bars.className = "familyBars";
  const usage = {};
  for (const u of view.usage || []) usage[String(u.day).slice(0, 10)] = u.minutes;
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  const most = Math.max(30, ...days.map((d) => usage[dayKey(d)] || 0));
  for (const d of days) {
    const minutes = usage[dayKey(d)] || 0;
    const col = document.createElement("div");
    col.className = "familyBar";
    col.title = d.toLocaleDateString([], { weekday: "long" }) + ": " + minutesWords(minutes);
    const fill = document.createElement("span");
    fill.style.height = Math.round((minutes / most) * 100) + "%"; // (how tall: the minutes that day)
    const label = document.createElement("small");
    label.textContent = d.toLocaleDateString([], { weekday: "short" });
    const amount = document.createElement("small");
    amount.textContent = minutesWords(minutes, true);
    col.append(amount, fill, label);
    bars.appendChild(col);
  }
  body.append(heading, bars);
  // Their friends
  const friendHeading = document.createElement("small");
  friendHeading.className = "familyHeading";
  const list = view.friends || [];
  friendHeading.textContent = list.length === 1 ? "1 friend" : list.length + " friends";
  const names = document.createElement("p");
  names.className = "familyFriends";
  names.textContent = list.length ? list.map((f) => (f.display_name || f.username) + " (@" + f.username + ")").join(", ") : "No friends yet.";
  body.append(friendHeading, names);
  // Their rules
  const rules = view.rules || {};
  const form = document.createElement("form");
  form.className = "familyRules";
  form.noValidate = true;
  const breakLabel = document.createElement("label");
  breakLabel.textContent = "Break reminder ";
  const breakPick = document.createElement("select");
  breakPick.className = "familyBreak";
  for (const [value, words] of [["", "Let them choose"], ["0", "Off"], ["30", "After 30 minutes"], ["60", "After 1 hour"], ["120", "After 2 hours"]]) {
    const o = document.createElement("option");
    o.value = value;
    o.textContent = words;
    breakPick.appendChild(o);
  }
  breakPick.value = rules.break_after === null || rules.break_after === undefined ? "" : String(rules.break_after);
  breakLabel.appendChild(breakPick);
  const quietLabel = document.createElement("label");
  quietLabel.textContent = "Quiet hours ";
  const quietPick = document.createElement("select");
  quietPick.className = "familyQuiet";
  for (const [value, words] of [["", "Let them choose"], ["on", "On"], ["off", "Off"]]) {
    const o = document.createElement("option");
    o.value = value;
    o.textContent = words;
    quietPick.appendChild(o);
  }
  quietPick.value = rules.quiet === null || rules.quiet === undefined ? "" : rules.quiet ? "on" : "off";
  quietLabel.appendChild(quietPick);
  const from = document.createElement("input");
  from.className = "loginInput familyFrom";
  from.value = rules.quiet_from || "21:00";
  from.setAttribute("aria-label", "Quiet hours from (like 21:00)");
  const to = document.createElement("input");
  to.className = "loginInput familyTo";
  to.value = rules.quiet_to || "07:00";
  to.setAttribute("aria-label", "Quiet hours to (like 07:00)");
  const times = document.createElement("div");
  times.className = "familyTimes";
  times.append(document.createTextNode("from "), from, document.createTextNode(" to "), to);
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "weeklyGo";
  setIconLabel(save, "save", "Save");
  const note = document.createElement("small");
  note.className = "familyWords";
  note.setAttribute("role", "status");
  form.append(breakLabel, quietLabel, times, save, note);
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const start = readTypedTime(from.value); // (settings.js: "9 pm", "21:00"…)
    const end = readTypedTime(to.value);
    if (quietPick.value === "on" && (!start || !end)) {
      note.textContent = "Type the times like 21:00 or 9 pm.";
      return;
    }
    try {
      await Server.setFamilyRules(child, {
        breakAfter: breakPick.value === "" ? null : Number(breakPick.value),
        quiet: quietPick.value === "" ? null : quietPick.value === "on",
        quietFrom: start || null,
        quietTo: end || null,
      });
    } catch (problem) {
      note.textContent = friendlyError(problem);
      return;
    }
    note.textContent = "Saved. " + nameOf(child) + " gets them the next time they open Sunrise.";
  });
  body.appendChild(form);
  const unlink = document.createElement("button");
  unlink.type = "button";
  unlink.className = "familyUnlink";
  setIconLabel(unlink, "x", "Unlink");
  unlink.addEventListener("click", async function () {
    if (!(await askYesNo("Unlink " + nameOf(child) + "?", { words: "You won't see their time on Sunrise or their friends any more, and their rules go.", yes: "Unlink", danger: true }))) return;
    try {
      await Server.unlinkChild(child);
    } catch (problem) {
      note.textContent = friendlyError(problem);
      return;
    }
    await loadFamily();
  });
  body.appendChild(unlink);
}
function minutesWords(minutes, short) {
  if (!minutes) return short ? "0" : "no time";
  if (minutes < 60) return minutes + (short ? "m" : minutes === 1 ? " minute" : " minutes");
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return short ? h + "h" + (m ? m : "") : h + (h === 1 ? " hour" : " hours") + (m ? " " + m + " minutes" : "");
}
