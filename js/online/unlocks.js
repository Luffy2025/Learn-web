// Rewards you unlock (fun.js keeps your streaks and badges)
//
// Some things are locked until you've earned them: two brushes, two
// profile backgrounds, a profile colour, two picture frames and two name
// colours (looks.js). The Badges window lists them,
// and what to do for each. When you unlock one, a note says so.

const unlockList = [
  { id: "brush-gold", kind: "brush", value: "gold", icon: "sparkle", colour: "#e8a400", name: "Gold brush", how: "Earn 5 badges.", met: (s) => earnedBadges(s) >= 5 },
  { id: "brush-galaxy", kind: "brush", value: "galaxy", icon: "moon", colour: "#5f3dc4", name: "Galaxy brush", how: "Draw 7 days in a row.", met: (s) => s.streak.best >= 7 },
  { id: "back-galaxy", kind: "background", value: "galaxy", icon: "sparkles", colour: "#3b2a8a", name: "Galaxy profile background", how: "Win a game with friends.", met: (s) => Boolean(s.earned["first-win"]) },
  { id: "back-gold", kind: "background", value: "gold", icon: "crown", colour: "#e8a400", name: "Gold profile background", how: "Earn 10 badges.", met: (s) => earnedBadges(s) >= 10 },
  { id: "colour-gold", kind: "colour", value: "gold", icon: "medal", colour: "#e8a400", name: "Gold profile colour", how: "Draw 10 daily challenges.", met: (s) => s.challenges >= 10 },
  { id: "frame-gold", kind: "frame", value: "gold", icon: "circle", colour: "#e8a400", name: "Gold picture frame", how: "Earn 8 badges.", met: (s) => earnedBadges(s) >= 8 },
  { id: "frame-galaxy", kind: "frame", value: "galaxy", icon: "circle-dot", colour: "#7b2ff7", name: "Galaxy picture frame", how: "Win a contest or a weekly challenge.", met: (s) => Boolean(s.earned["contest-winner"] || s.earned["weekly-winner"]) },
  { id: "name-gold", kind: "name", value: "gold", icon: "type", colour: "#d49b00", name: "Gold name", how: "Draw 14 days in a row.", met: (s) => s.streak.best >= 14 },
  { id: "frame-sparkle", kind: "frame", value: "sparkle", icon: "sparkles", colour: "#f59f00", name: "Sparkle picture frame (it twinkles)", how: "Reach level 3.", met: () => myLevel >= 3 },
  { id: "frame-shimmer", kind: "frame", value: "shimmer", icon: "sparkle", colour: "#339af0", name: "Shimmer picture frame (its colours slide)", how: "Reach level 6.", met: () => myLevel >= 6 },
  { id: "frame-spin", kind: "frame", value: "spin", icon: "rotate-cw", colour: "#7860d8", name: "Spin picture frame (it turns)", how: "Reach level 10.", met: () => myLevel >= 10 },
  { id: "name-galaxy", kind: "name", value: "galaxy", icon: "type", colour: "#ae3ec9", name: "Galaxy name", how: "Win 10 games with friends.", met: (s) => Boolean(s.earned["wins-10"]) },
];
function earnedBadges(s) {
  return Object.keys(s.earned || {}).length;
}
// Is it yours? (Things that aren't rewards always are)
function isUnlocked(kind, value) {
  const reward = unlockList.find((u) => u.kind === kind && u.value === value);
  if (!reward) return true;
  return Boolean(funStats && reward.met(funStats));
}
function unlockFor(kind, value) {
  return unlockList.find((u) => u.kind === kind && u.value === value) || null;
}

// After your badges load (fun.js checkBadges): lock or unlock the brushes,
// and say so when something new is yours
function refreshUnlocks(announce) {
  for (const option of document.querySelectorAll("#brushType option")) {
    const reward = unlockFor("brush", option.value);
    if (!reward) continue;
    const open = isUnlocked("brush", option.value);
    option.disabled = !open;
    option.textContent = reward.name.replace(" brush", "") + (open ? "" : " (locked: " + reward.how.replace(/\.$/, "").toLowerCase() + ")");
  }
  if (!funStats || !currentUser) return;
  const key = "sunrise-unlocked-" + currentUser.id;
  let known;
  try {
    known = JSON.parse(localStorage.getItem(key) || "null");
  } catch (problem) {
    known = null;
  }
  const now = unlockList.filter((u) => u.met(funStats)).map((u) => u.id);
  if (Array.isArray(known) && announce) for (const id of now) if (!known.includes(id)) showUnlockToast(unlockList.find((u) => u.id === id));
  try {
    localStorage.setItem(key, JSON.stringify(now));
  } catch (problem) {
    // (fine)
  }
}
function showUnlockToast(reward) {
  const toast = document.createElement("div");
  toast.className = "badgeToast unlockToast";
  const icon = document.createElement("span");
  icon.className = "badgeToastIcon";
  const inner = iconElement(reward.icon);
  inner.style.color = reward.colour;
  icon.appendChild(inner);
  const words = document.createElement("div");
  const top = document.createElement("small");
  top.textContent = "Unlocked!";
  const name = document.createElement("b");
  name.textContent = reward.name;
  words.append(top, name);
  toast.append(icon, words);
  toast.addEventListener("click", openBadges);
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("going"), 4000);
  setTimeout(() => toast.remove(), 4600);
}
// The rewards list at the bottom of the Badges window (fun.js openBadges)
function rewardTiles(holder) {
  const title = document.createElement("h4");
  title.className = "rewardTitle";
  title.textContent = "Rewards";
  holder.appendChild(title);
  const grid = document.createElement("div");
  grid.className = "rewardList";
  grid.id = "rewardList";
  for (const reward of unlockList) {
    const open = Boolean(funStats && reward.met(funStats));
    const tile = document.createElement("div");
    tile.className = "badgeTile rewardTile" + (open ? " earned" : "");
    const icon = document.createElement("span");
    icon.className = "badgeIcon";
    const inner = iconElement(open ? reward.icon : "lock");
    if (open) inner.style.color = reward.colour;
    icon.appendChild(inner);
    const name = document.createElement("b");
    name.textContent = reward.name;
    const how = document.createElement("small");
    how.textContent = open ? "Yours! " + (reward.kind === "brush" ? "In Tools → brushes." : "In Settings → Your profile.") : reward.how;
    tile.append(icon, name, how);
    grid.appendChild(tile);
  }
  holder.appendChild(grid);
}
// Locked choices in Settings → Your profile (profile.js): greyed out, with
// what to do in their bubble
function lockChoices(box, kind) {
  for (const b of box.querySelectorAll("button[data-value]")) {
    const reward = unlockFor(kind, b.dataset.value);
    if (!reward || isUnlocked(kind, b.dataset.value)) continue;
    b.disabled = true;
    b.classList.add("locked");
    b.title = "Locked: " + reward.how;
    b.appendChild(iconElement("lock"));
  }
}
