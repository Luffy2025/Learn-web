// Fun: the daily drawing challenge, your drawing streak, and badges.
// (The days you drew and your badges are kept on the server, so they're
// the same on every device: update 10 in supabase/updates)

// ===== Daily challenge =====
// Everyone gets the same one each day (it changes at midnight where you are)
const challengePrompts = [
  "a dragon", "your dream treehouse", "a robot pet", "a monster under the bed", "a city on the moon",
  "your favourite food with a face", "an underwater castle", "a superhero cat", "a rocket ship", "a magic potion",
  "a giant flower", "a friendly ghost", "the view from your window", "a dinosaur at the beach", "a flying car",
  "your shoes", "a secret door", "a rainy day", "a mermaid", "a volcano",
  "an owl at night", "your dream bedroom", "a pirate ship", "a snowman on holiday", "a tiny house in a teacup",
  "an alien's selfie", "a jungle", "a self-portrait", "a sandwich tower", "a bird's nest",
  "a wizard's hat", "a crazy hairstyle", "a hot air balloon", "a castle made of sweets", "a whale in the sky",
  "a musical instrument", "a bug's world", "a treasure map", "a sunset", "a train",
  "your favourite animal as a person", "a spooky forest", "a fruit with legs", "a lighthouse", "a dragon's egg",
  "a time machine", "a cloud animal", "an ice cream shop", "a knight", "a garden",
  "a planet nobody has found", "a mask", "a dancing robot", "a penguin party", "a bridge",
  "a monster truck", "a unicorn", "a tree house village", "the best birthday cake", "a sea turtle",
];
function dayKey(date) {
  const d = date || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function todaysChallenge() {
  const days = Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 86400000);
  const season = seasonNow(); // (Christmas, Halloween…: that season's ideas, seasons.js)
  if (season) return season.words[days % season.words.length];
  return challengePrompts[(days * 37) % challengePrompts.length]; // (a jumbled order)
}
const challengeTitle = "Challenge: ";
async function startChallenge() {
  const before = currentDrawing;
  await startFromTemplate(templates[0], null);
  if (!currentDrawing || currentDrawing === before) return; // (too many drawings: the home page says so)
  const title = (challengeTitle + todaysChallenge()).slice(0, 60);
  currentDrawing.title = title;
  document.getElementById("drawingTitle").value = title;
  scheduleAutosave();
}

// ===== Days you drew (streaks) =====
// Called for every change you make in a drawing (see saveState). Tells
// the server once a day (or again, the first time you draw the challenge)
function noteDrawingDay() {
  if (!currentUser || !currentDrawing || undoHistory.length < 2) return; // (just opening one doesn't count)
  const today = dayKey();
  const challenge = currentDrawing.title === challengeTitle + todaysChallenge();
  const told = "sunrise-drew-" + currentUser.id;
  const already = localStorage.getItem(told) || "";
  const want = today + (challenge ? "c" : "");
  if (already === want || already === today + "c") {
    noteSpecialBadges();
    return;
  }
  localStorage.setItem(told, want);
  Server.iDrewToday(today, challenge)
    .then(function () {
      return checkBadges(true);
    })
    .catch(function () {
      localStorage.setItem(told, already); // (try again next time)
    });
  noteSpecialBadges();
}
// Badges you can only see happening here: an animation, drawing together
function noteSpecialBadges() {
  if (typeof animFrames !== "undefined" && animFrames && animFrames.length >= 2) earnBadge("animator");
  if (typeof drawingTogether === "function" && drawingTogether()) earnBadge("team");
}

// The streak: days in a row up to today (or yesterday, if you haven't
// drawn yet today). Also the longest one ever.
// Streak freezes: each week (Monday to Sunday) you draw on 3 days, you
// earn one (you can keep 2). A day you miss uses one up, and the streak
// carries on (that day doesn't add to it). It's all worked out from the
// days you drew, so it's the same on every device
const mostFreezes = 2;
function streaks(days) {
  const set = new Set(days.map((d) => d.day));
  const today = dayKey();
  const sorted = [...set].sort();
  let run = 0;
  let best = 0;
  let freezes = 0;
  const used = []; // the days a freeze saved
  const weekCount = {};
  const earnedWeek = new Set();
  if (sorted.length) {
    const d = new Date(sorted[0] + "T12:00:00");
    for (;;) {
      const key = dayKey(d);
      if (key > today) break;
      const monday = new Date(d);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      const week = dayKey(monday);
      if (set.has(key)) {
        run++;
        weekCount[week] = (weekCount[week] || 0) + 1;
        if (weekCount[week] >= 3 && !earnedWeek.has(week)) {
          earnedWeek.add(week);
          freezes = Math.min(mostFreezes, freezes + 1);
        }
      } else if (key !== today) {
        if (run > 0 && freezes > 0) {
          freezes--;
          used.push(key);
        } else run = 0;
      }
      best = Math.max(best, run);
      d.setDate(d.getDate() + 1);
    }
  }
  return { now: run, best, drewToday: set.has(today), freezes, freezesUsed: used };
}

// ===== Badges =====
const badgeList = [
  { id: "first-drawing", icon: "brush", colour: "#7860d8", name: "First drawing", how: "Draw something.", met: (s) => s.days.length >= 1 },
  { id: "streak-3", icon: "flame", colour: "#f76707", name: "On fire", how: "Draw 3 days in a row.", met: (s) => s.streak.best >= 3 },
  { id: "streak-7", icon: "zap", colour: "#f59f00", name: "A whole week", how: "Draw 7 days in a row.", met: (s) => s.streak.best >= 7 },
  { id: "streak-30", icon: "trophy", colour: "#e8a400", name: "Unstoppable", how: "Draw 30 days in a row.", met: (s) => s.streak.best >= 30 },
  { id: "challenge-1", icon: "target", colour: "#e03131", name: "Challenge accepted", how: "Draw a daily challenge.", met: (s) => s.challenges >= 1 },
  { id: "challenge-10", icon: "medal", colour: "#f59f00", name: "Challenge champion", how: "Draw 10 daily challenges.", met: (s) => s.challenges >= 10 },
  { id: "days-50", icon: "calendar", colour: "#1c7ed6", name: "Fifty days", how: "Draw on 50 different days.", met: (s) => s.days.length >= 50 },
  { id: "animator", icon: "clapperboard", colour: "#ae3ec9", name: "Animator", how: "Make an animation with 2 or more frames." },
  { id: "team", icon: "handshake", colour: "#12b886", name: "Team player", how: "Draw together with a friend." },
  { id: "caller", icon: "phone", colour: "#2f9e44", name: "Let's talk", how: "Have a call with a friend." },
  { id: "chatty", icon: "message-circle", colour: "#1c7ed6", name: "Chatty", how: "Send 100 messages.", met: (s) => s.messagesSent >= 100 },
  { id: "weekly-winner", icon: "crown", colour: "#e8a400", name: "Weekly winner", how: "Get the most votes in a weekly challenge." },
  { id: "contest-winner", icon: "medal", colour: "#1c7ed6", name: "Contest winner", how: "Win a contest with your friends." },
  { id: "friendly", icon: "hand", colour: "#f08c00", name: "Friendly", how: "Have 5 friends.", met: (s) => s.friends >= 5 },
  { id: "first-win", icon: "swords", colour: "#e03131", name: "Winner", how: "Win a game with friends." },
  { id: "wins-10", icon: "party-popper", colour: "#ae3ec9", name: "Champion", how: "Win 10 games with friends." },
];
let funStats = null; // { days, challenges, streak, messagesSent, friends, earned: { id: date } }
let funWorks = true; // false = the server doesn't have update 10 yet

// Load your numbers, and give any badges you've just earned.
// (announce = say "New badge!")
async function checkBadges(announce) {
  if (!currentUser) return;
  let row;
  try {
    row = (await Server.myFunStats())[0];
  } catch (problem) {
    funWorks = false;
    showFunBar();
    refreshUnlocks(false); // (no badges: the rewards stay locked)
    return;
  }
  funWorks = true;
  const days = row.days || [];
  funStats = {
    days,
    challenges: days.filter((d) => d.challenge).length,
    streak: streaks(days),
    messagesSent: row.messages_sent || 0,
    friends: Number(row.friends) || 0,
    earned: {},
  };
  for (const b of row.badges || []) funStats.earned[b.badge] = b.earned_at;
  for (const badge of badgeList)
    if (badge.met && !funStats.earned[badge.id] && badge.met(funStats)) await earnBadge(badge.id, announce);
  showFunBar();
  refreshUnlocks(announce); // brushes and profile looks you've unlocked (unlocks.js)
  refreshLevel(announce); // your points and level (profilemore.js)
}
const badgesAsked = new Set(); // (so the same one isn't sent twice at once)
async function earnBadge(id, announce = true) {
  if (!currentUser || !funWorks || badgesAsked.has(id) || (funStats && funStats.earned[id])) return;
  badgesAsked.add(id);
  try {
    await Server.earnBadge(id);
  } catch (problem) {
    badgesAsked.delete(id);
    return;
  }
  if (funStats) funStats.earned[id] = new Date().toISOString();
  const badge = badgeList.find((b) => b.id === id);
  if (announce && badge) showBadgeToast(badge);
  showFunBar();
  refreshUnlocks(announce); // (a new badge can unlock something: unlocks.js)
}

// A badge's icon, in its own colour
function badgeIcon(badge) {
  const pic = iconElement(badge.icon);
  pic.style.color = badge.colour;
  return pic;
}

// "New badge: Animator!" for a few seconds
function showBadgeToast(badge) {
  const toast = document.createElement("div");
  toast.className = "badgeToast";
  const icon = document.createElement("span");
  icon.className = "badgeToastIcon";
  icon.appendChild(badgeIcon(badge));
  const words = document.createElement("div");
  const top = document.createElement("small");
  top.textContent = "New badge!";
  const name = document.createElement("b");
  name.textContent = badge.name;
  words.append(top, name);
  toast.append(icon, words);
  toast.addEventListener("click", openBadges);
  document.body.appendChild(toast);
  setTimeout(function () {
    toast.classList.add("going");
  }, 4000);
  setTimeout(function () {
    toast.remove();
  }, 4600);
}

// ===== On the Draw home page: today's challenge, streak, badges =====
// ----- Challenge streaks with friends (update 19) -----
// Days in a row you and a friend both drew the daily challenge, on the
// challenge card: "With friends: Alex 4, Sam 2". And a nudge when a friend
// has drawn today's and you haven't yet
let friendStreaks = []; // [{ id, streak, last_both, their_last }]
async function loadFriendStreaks() {
  if (!currentUser || !Server.friendChallengeStreaks) return;
  try {
    friendStreaks = await Server.friendChallengeStreaks();
  } catch (problem) {
    friendStreaks = []; // (no update 19 yet)
    return;
  }
  await learnPeople(friendStreaks.map((f) => f.id));
  showFunBar();
}
function showFriendStreaks(card, doneToday) {
  const going = friendStreaks.filter((f) => f.streak > 0).sort((a, b) => b.streak - a.streak);
  // (friends who drew it today, where you are: their day is today or later)
  const today = dayKey();
  const drewToday = friendStreaks.filter((f) => f.their_last && String(f.their_last) >= today);
  if (!going.length && !(drewToday.length && !doneToday)) return;
  const row = document.createElement("div");
  row.className = "friendStreaks";
  row.id = "friendStreaks";
  if (going.length) {
    const label = document.createElement("small");
    label.textContent = "With friends:";
    row.appendChild(label);
    for (const f of going.slice(0, 4)) {
      const chip = document.createElement("span");
      chip.className = "friendStreak";
      chip.title = "You and " + nameOf(f.id) + " drew the challenge " + f.streak + (f.streak === 1 ? " day" : " days in a row");
      const n = document.createElement("b");
      n.textContent = String(f.streak);
      const name = document.createElement("span");
      name.textContent = nameOf(f.id);
      chip.append(avatarElement(f.id, 26), name, iconElement("flame"), n);
      row.appendChild(chip);
    }
  }
  if (drewToday.length && !doneToday) {
    const nudge = document.createElement("small");
    nudge.className = "friendStreakNudge";
    nudge.textContent =
      (drewToday.length === 1 ? nameOf(drewToday[0].id) : nameOf(drewToday[0].id) + " and " + (drewToday.length - 1) + (drewToday.length === 2 ? " other" : " others")) +
      " drew today's challenge. Your turn!";
    row.appendChild(nudge);
  }
  card.appendChild(row);
}

function showFunBar() {
  const bar = document.getElementById("funBar");
  if (!bar) return;
  showSeasonBanner(); // (Christmas, Halloween…: seasons.js)
  bar.textContent = "";
  // Today's challenge
  const card = document.createElement("div");
  card.className = "funCard challengeCard";
  const label = document.createElement("small");
  label.textContent = "TODAY'S CHALLENGE";
  const what = document.createElement("b");
  what.textContent = "Draw " + todaysChallenge();
  const go = document.createElement("button");
  go.id = "challengeButton";
  const doneToday = funStats && funStats.days.some((d) => d.day === dayKey() && d.challenge);
  setIconLabel(go, doneToday ? "check" : "pencil", doneToday ? "Done! Draw another" : "Start drawing");
  go.addEventListener("click", startChallenge);
  card.append(label, what, go);
  showFriendStreaks(card, doneToday);
  bar.appendChild(card);
  if (!funWorks) return; // (no streaks or badges until the server has update 10)
  // Streak
  const streak = document.createElement("div");
  streak.className = "funCard streakCard";
  const flame = document.createElement("span");
  flame.className = "bigEmoji";
  const now = funStats ? funStats.streak.now : 0;
  flame.classList.add(now > 0 ? "lit" : "sprout");
  flame.appendChild(iconElement(now > 0 ? "flame" : "sprout"));
  const streakWords = document.createElement("div");
  const count = document.createElement("b");
  count.id = "streakCount";
  count.textContent = now === 1 ? "1 day" : now + " days";
  const streakNote = document.createElement("small");
  streakNote.textContent =
    now === 0
      ? "Draw today to start a streak!"
      : funStats.streak.drewToday
        ? "in a row. Best: " + funStats.streak.best
        : "in a row. Draw today to keep it going!";
  streakWords.append(count, streakNote);
  // Streak freezes: how many you have, and when one saved your streak
  const ice = funStats ? funStats.streak.freezes : 0;
  const saved = funStats ? funStats.streak.freezesUsed.filter((d) => d >= dayKey(new Date(Date.now() - 7 * 864e5))) : [];
  const freeze = document.createElement("small");
  freeze.className = "streakFreeze";
  freeze.id = "streakFreeze";
  setIconLabel(freeze, "snowflake", saved.length && now > 0 ? "A freeze saved your streak!" : ice === 1 ? "1 streak freeze" : ice + " streak freezes");
  freeze.title = "Draw on 3 days in a week to earn a streak freeze (you can keep 2). If you miss a day, one is used and your streak carries on.";
  streakWords.appendChild(freeze);
  streak.append(flame, streakWords);
  bar.appendChild(streak);
  // Badges
  const badges = document.createElement("button");
  badges.className = "funCard badgeCard";
  badges.id = "badgeButton";
  const earned = badgeList.filter((b) => funStats && funStats.earned[b.id]);
  const shelf = document.createElement("span");
  shelf.className = "badgeShelf";
  if (earned.length) for (const b of earned.slice(-4)) shelf.appendChild(badgeIcon(b));
  else shelf.appendChild(iconElement("award"));
  const badgeWords = document.createElement("div");
  const n = document.createElement("b");
  n.textContent = earned.length + " of " + badgeList.length + " badges";
  const see = document.createElement("small");
  see.textContent = myLevel > 1 ? "Level " + myLevel + " · See them all" : "See them all"; // (your level: profilemore.js)
  badgeWords.append(n, see);
  badges.append(shelf, badgeWords);
  badges.addEventListener("click", openBadges);
  bar.appendChild(badges);
  bar.appendChild(weeklyCard()); // the weekly challenge (weekly.js)
  bar.appendChild(contestCard()); // contests with friends (contests.js)
  bar.appendChild(comicCard()); // comics with friends (comics.js)
  bar.appendChild(requestCard()); // drawing requests (requests.js)
  bar.appendChild(recapCard()); // your month (recap.js)
}

// The Badges window: every badge, earned ones in colour
function openBadges() {
  const dialog = document.getElementById("badgeDialog");
  const list = document.getElementById("badgeList");
  list.textContent = "";
  if (!funWorks) list.textContent = "Badges need the newest server update (update 10 in supabase/updates).";
  for (const badge of badgeList) {
    const when = funStats && funStats.earned[badge.id];
    const tile = document.createElement("div");
    tile.className = "badgeTile" + (when ? " earned" : "");
    const icon = document.createElement("span");
    icon.className = "badgeIcon";
    icon.appendChild(badgeIcon(badge));
    const name = document.createElement("b");
    name.textContent = badge.name;
    const how = document.createElement("small");
    how.textContent = when ? "Earned " + new Date(when).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : badge.how;
    tile.append(icon, name, how);
    list.appendChild(tile);
  }
  rewardTiles(list); // what you can unlock (unlocks.js)
  if (!dialog.open) dialog.showModal();
}
