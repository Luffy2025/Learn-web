// Take a break (Settings → Feel → Take-a-break reminder)
//
// After you've used Sunrise for a while (1 hour to start with: you can
// pick 30 minutes, 2 hours, or off), a friendly note at the top suggests
// a break. Only the time Sunrise is on screen counts, and being away for
// 10 minutes or more starts the count again. "5 more minutes" asks again
// in 5 minutes; "OK, I'll take a break" starts the count again.

const breakAwayLong = 10 * 60 * 1000; // away this long = you had a break
const breakSnooze = 5 * 60 * 1000;
let breakUsed = Number(sessionStorage.getItem("sunrise-break-used")) || 0; // ms on screen
let breakTick = Date.now();
let breakAwayAt = null;
let breakSnoozedTo = 0; // (after "5 more minutes": the time on screen to ask again at)

function breakLimit() {
  const minutes = (typeof familyLook === "function" ? familyLook(lookNow()) : lookNow()).breakAfter; // (a grown-up may have set it: family.js)
  return minutes > 0 ? minutes * 60 * 1000 : 0;
}
// Every 15 seconds: count the time, and maybe say so
function countBreakTime() {
  const now = Date.now();
  const gap = now - breakTick;
  breakTick = now;
  if (!currentUser || document.visibilityState !== "visible") return;
  breakUsed += Math.min(gap, 30000); // (a sleeping computer doesn't count)
  countFamilyTime(Math.min(gap, 30000)); // (time on Sunrise, for Family view: family.js)
  try {
    sessionStorage.setItem("sunrise-break-used", String(breakUsed));
  } catch (problem) {
    // (fine)
  }
  maybeShowBreakNote();
}
function maybeShowBreakNote() {
  const limit = breakLimit();
  if (!limit || breakUsed < Math.max(limit, breakSnoozedTo) || document.getElementById("breakNote")) return;
  // Not over a window, a call or a game with friends: wait for it to end
  if (document.querySelector("dialog[open]") || (typeof call !== "undefined" && call) || (typeof inGameWithFriends === "function" && inGameWithFriends())) return;
  showBreakNote();
}
function breakTimeWords(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return minutes + " minutes";
  const hours = Math.round(minutes / 30) / 2;
  return hours === 1 ? "an hour" : hours + " hours";
}
function showBreakNote() {
  const note = document.createElement("div");
  note.id = "breakNote";
  note.setAttribute("role", "status");
  const title = document.createElement("b");
  setIconLabel(title, "sun", "Time for a break?");
  const words = document.createElement("p");
  words.textContent = "You've been on Sunrise for " + breakTimeWords(breakUsed) + ". Stretch, have a drink of water and rest your eyes. Your drawings are saved.";
  const buttons = document.createElement("div");
  buttons.className = "newHomeButtons";
  const later = document.createElement("button");
  later.type = "button";
  later.id = "breakLater";
  later.textContent = "5 more minutes";
  later.addEventListener("click", function () {
    breakSnoozedTo = breakUsed + breakSnooze;
    note.remove();
  });
  const ok = document.createElement("button");
  ok.type = "button";
  ok.id = "breakOk";
  ok.className = "newHomeGo";
  setIconLabel(ok, "check", "OK, I'll take a break");
  ok.addEventListener("click", function () {
    restartBreakCount();
    note.remove();
  });
  buttons.append(later, ok);
  note.append(title, words, buttons);
  document.body.appendChild(note);
}
function restartBreakCount() {
  breakUsed = 0;
  breakSnoozedTo = 0;
  try {
    sessionStorage.setItem("sunrise-break-used", "0");
  } catch (problem) {
    // (fine)
  }
}
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden") {
    breakAwayAt = Date.now();
    return;
  }
  breakTick = Date.now();
  if (breakAwayAt && Date.now() - breakAwayAt >= breakAwayLong) {
    restartBreakCount(); // (you had a break)
    const note = document.getElementById("breakNote");
    if (note) note.remove();
  }
  breakAwayAt = null;
});
setInterval(countBreakTime, 15000);
