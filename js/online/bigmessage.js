// Big messages from Sunrise (docs/design/GARDEN_FARM_PRD.md, "stage A"; update 59): what Sunrise's admin sends (to
// one person or to everyone) shows once, in a big window over everything: "A message from Sunrise", the words, and
// Close. It comes within seconds while you're on (its own live channel, as calls have: if the server has no big
// messages yet, chat and everything else still work), else when you sign in or come back to the page (and every 30
// seconds while the page shows). It waits until you're free: never over another window, a call, a game being played,
// the tour or the tutorial's offer; it shows at the next calm moment. Every way of closing it counts as read, so it
// never shows again, on any device. Signing out closes it and forgets the queue (nobody else on this device sees it).
// (The whole of Sunrise's: never World's own; World stops its keys while a dialog is open)

let bigQueue = []; // ({ id, words, at }) waiting to be shown, oldest first
const bigSeen = new Set(); // (ids shown or queued: one id once, heard live and read again)
let bigStopLive = null;
let bigTimer = null;
let bigCalm = null; // (a short check for a calm moment while the queue isn't empty)
let bigOff = false; // (the server has no big messages (before update 59): stopped after the first "missing")
let bigWho = null; // (who it's for: an answer that comes after sign-out is dropped)
let bigShowing = null; // (the message in the window now)
let bigOf = 0; // (how many were waiting when this run of them began: "1 of 3")
let bigAt = 0;

function startBigMessages() {
  stopBigMessages();
  if (!currentUser) return;
  bigOff = false;
  bigWho = currentUser.id;
  const listening = bigWho; // (who this channel was opened for: a row heard after a sign-out is dropped)
  try {
    bigStopLive = Server.listenBigMessages(function (row) {
      if (row && bigWho === listening) queueBigMessages([row]);
    });
  } catch (problem) {
    bigStopLive = null; // (no live channel: the checks still find them)
  }
  checkBigMessages();
  bigTimer = setInterval(function () {
    if (document.visibilityState === "visible") checkBigMessages();
  }, 30000);
}
function stopBigMessages() {
  if (bigStopLive) {
    try {
      bigStopLive();
    } catch (problem) {
      // (fine)
    }
  }
  bigStopLive = null;
  clearInterval(bigTimer);
  bigTimer = null;
  clearInterval(bigCalm);
  bigCalm = null;
  bigQueue = [];
  bigSeen.clear();
  bigWho = null;
  bigShowing = null;
  bigOf = 0;
  bigAt = 0;
  const d = document.getElementById("bigMessageDialog");
  if (d && d.open) d.close();
}
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && bigWho) checkBigMessages();
});

// (the server's list of yours not read yet; before update 59 it's missing: stop asking)
async function checkBigMessages() {
  if (bigOff || !bigWho || typeof Server === "undefined" || !Server.bigMessagesWaiting) return;
  const asked = bigWho;
  let list = [];
  try {
    list = await Server.bigMessagesWaiting();
  } catch (problem) {
    if (/PGRST202|Could not find the function|does not exist|schema cache/i.test(String((problem && [problem.code, problem.message].join(" ")) || problem))) {
      bigOff = true;
      if (bigStopLive) bigStopLive();
      bigStopLive = null;
      clearInterval(bigTimer);
      bigTimer = null;
    }
    return;
  }
  if (asked !== bigWho) return; // (signed out, or someone else signed in, meanwhile)
  queueBigMessages(list || []);
}
function queueBigMessages(list) {
  for (const m of list) {
    const id = Number(m && m.id);
    if (!id || bigSeen.has(id) || m.taken_back) continue;
    bigSeen.add(id);
    bigQueue.push({ id, words: String(m.words || ""), at: m.at || "" });
  }
  bigQueue.sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.id - b.id);
  showBigMessageWhenFree();
}

// (busy: another window open, a call, a game being played (with friends, or alone on the games screen), the tour or
// the tutorial's offer: as the break note waits (breaks.js))
function bigBusy() {
  if (document.querySelector("dialog[open]")) return true;
  if (typeof call !== "undefined" && call) return true;
  if (typeof inGameWithFriends === "function" && inGameWithFriends()) return true;
  if (typeof gameNow !== "undefined" && gameNow && typeof currentScreen !== "undefined" && currentScreen === "games") return true;
  if (typeof tourNow !== "undefined" && tourNow) return true;
  if (typeof tutorialRun !== "undefined" && tutorialRun) return true;
  if (document.getElementById("tutorialOffer")) return true;
  return false;
}
function showBigMessageWhenFree() {
  if (bigShowing || !bigQueue.length) return;
  if (bigBusy()) {
    if (!bigCalm) {
      bigCalm = setInterval(function () {
        if (!bigQueue.length || bigShowing) {
          clearInterval(bigCalm);
          bigCalm = null;
          return;
        }
        if (!bigBusy()) {
          clearInterval(bigCalm);
          bigCalm = null;
          showBigMessage();
        }
      }, 2000);
    }
    return;
  }
  showBigMessage();
}

function bigMessageDialog() {
  let d = /** @type {HTMLDialogElement} */ (document.getElementById("bigMessageDialog"));
  if (d) return d;
  d = /** @type {HTMLDialogElement} */ (document.createElement("dialog"));
  d.id = "bigMessageDialog";
  d.setAttribute("aria-labelledby", "bigMessageTitle");
  d.setAttribute("aria-describedby", "bigMessageWords");
  const title = document.createElement("h2");
  title.id = "bigMessageTitle";
  setIconLabel(title, "megaphone", "A message from Sunrise");
  const count = document.createElement("p");
  count.id = "bigMessageCount";
  const words = document.createElement("p");
  words.id = "bigMessageWords";
  const safe = document.createElement("p");
  safe.id = "bigMessageSafe";
  safe.textContent = "Sunrise never asks for your password.";
  const buttons = document.createElement("div");
  buttons.className = "bigMessageButtons";
  const close = document.createElement("button");
  close.type = "button";
  close.id = "bigMessageClose";
  close.textContent = "Close";
  close.addEventListener("click", function () {
    d.close();
  });
  buttons.append(close);
  d.append(title, count, words, safe, buttons);
  // (every way of closing it (Close, Escape, a phone's pull-down or a tap outside) counts as read)
  d.addEventListener("close", bigMessageClosed);
  document.body.append(d);
  return d;
}
// (just before showing: the server asked again, so one taken back, or read on another device, since it was queued is
// dropped; no answer (a blip): shown as queued)
async function showBigMessage() {
  if (bigShowing || !bigQueue.length || !bigWho) return;
  bigShowing = { id: 0 }; // (held while asking, so no second one starts)
  const asked = bigWho;
  try {
    const still = new Set(((await Server.bigMessagesWaiting()) || []).map((x) => Number(x.id)));
    bigQueue = bigQueue.filter((x) => still.has(x.id));
  } catch (problem) {
    // (shown as queued)
  }
  bigShowing = null;
  if (asked !== bigWho || !bigQueue.length || bigBusy()) return showBigMessageWhenFree();
  const m = bigQueue.shift();
  bigShowing = m;
  if (!bigOf || bigAt >= bigOf) {
    bigOf = bigQueue.length + 1;
    bigAt = 0;
  }
  bigAt++;
  const d = bigMessageDialog();
  document.getElementById("bigMessageWords").textContent = m.words; // (plain words: never a page's code)
  document.getElementById("bigMessageCount").textContent = bigOf > 1 ? bigAt + " of " + bigOf : "";
  document.getElementById("bigMessageCount").hidden = bigOf < 2;
  if (!d.open) d.showModal();
  const close = document.getElementById("bigMessageClose");
  if (close) close.focus();
}
function bigMessageClosed() {
  const m = bigShowing;
  bigShowing = null;
  if (m && bigWho && typeof Server !== "undefined" && Server.bigMessageRead) {
    Server.bigMessageRead(m.id).catch(function () {
      // (not counted this time: it may show once more next time)
    });
  }
  if (!bigQueue.length) {
    bigOf = 0;
    bigAt = 0;
    return;
  }
  setTimeout(showBigMessageWhenFree, 300);
}
