// Sunrise has a new home (sunriseHome in js/config.js). The old addresses
// (sunriseOldHosts there: GitHub Pages) keep working for everyone who
// already uses them, and only there, a note at the top says where the new
// home is:
// - Open the new home (log in there with the same account: drawings,
//   friends, chats and settings are all kept with your account)
// - Turn off notifications here (if they're on in this browser), so you
//   don't get every alert twice once you use the new home too
// - Not now (asks again in a week)
// Photos, videos and voice messages you've already received are kept in
// this browser only (the server deletes them once they're delivered), so
// they stay here: the note says so.
// It shows on the login page or Home, never over a drawing, a game or a call.

// (both from js/config.js: change them there)
const newHomeAddress = sunriseHome;
const newHomeLaterKey = "sunrise-new-home-later"; // (when Not now was pressed)

// host: this website's address (tests give the old one)
async function maybeShowNewHome(host) {
  if (!sunriseOldHosts.includes(host || location.hostname)) return;
  if (document.getElementById("newHomeNote")) return;
  let later = 0;
  try {
    later = Number(localStorage.getItem(newHomeLaterKey)) || 0;
  } catch (problem) {
    // (private browsing: it just shows)
  }
  if (Date.now() - later < 7 * 864e5) return;
  if (!["login", "home"].includes(currentScreen) || document.querySelector("dialog[open]")) return;
  const note = document.createElement("div");
  note.id = "newHomeNote";
  note.setAttribute("role", "status");
  const title = document.createElement("b");
  setIconLabel(title, "sparkles", "Sunrise has a new home");
  const words = document.createElement("p");
  words.textContent =
    "It's at " + new URL(newHomeAddress).host + ". Log in there with the same account: your drawings, friends, chats and settings are all there. " +
    "(Photos, videos and voice messages you've already received stay on this website.)";
  const buttons = document.createElement("div");
  buttons.className = "newHomeButtons";
  const go = document.createElement("a");
  go.className = "newHomeGo";
  go.href = newHomeAddress;
  go.target = "_blank";
  go.rel = "noopener";
  setIconLabel(go, "external-link", "Open the new home");
  const notNow = document.createElement("button");
  notNow.type = "button";
  notNow.textContent = "Not now";
  notNow.addEventListener("click", function () {
    try {
      localStorage.setItem(newHomeLaterKey, String(Date.now()));
    } catch (problem) {
      // (it shows again next time)
    }
    note.remove();
  });
  buttons.append(go);
  // Notifications on in this browser: offer to turn them off here
  let pushOn = false;
  try {
    pushOn = Boolean(currentUser) && (await notificationsOn()); // (notify.js)
  } catch (problem) {
    // (no notifications here)
  }
  if (pushOn) {
    const quiet = document.createElement("button");
    quiet.type = "button";
    quiet.id = "newHomeQuiet";
    setIconLabel(quiet, "bell-off", "Turn off notifications here");
    quiet.title = "So you don't get every alert twice once you use the new home";
    quiet.addEventListener("click", async function () {
      quiet.disabled = true;
      try {
        setPushIdListed(PUSH_OFF, currentUser.id, true); // (they stay off here: notify.js)
        await turnOffNotifications();
        quiet.replaceWith(Object.assign(document.createElement("small"), { textContent: "Notifications are off on this website." }));
      } catch (problem) {
        quiet.disabled = false;
      }
    });
    buttons.append(quiet);
  }
  buttons.append(notNow);
  note.append(title, words, buttons);
  if (!document.getElementById("newHomeNote")) document.body.appendChild(note);
}

// A moment after Sunrise opens (and again when you come back to it)
setTimeout(maybeShowNewHome, 2500);
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible") setTimeout(maybeShowNewHome, 1500);
});
