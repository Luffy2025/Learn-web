// Notifications: an alert for new chat messages, even when Sunrise is
// closed. You turn them on for each device in Account → Notifications.
//
// How it works: the browser gives this device a private address (a
// "subscription"). Sunrise saves it in your account. When someone sends
// you a message, the server's "send-notifications" function sends an
// alert to that address, and sw.js (the background helper) shows it.
// Setting up the server part: docs/SETUP-ONLINE.md, step 6.

const PUSH_USER = "sunrise-push-user"; // who turned them on, on this device
const PUSH_TROUBLE = "sunrise-push-trouble"; // turning them on failed here (this phone can't)

// Phones that often can't get website notifications: Huawei phones made
// since 2019 have no Google services (websites' notifications on Android
// go through Google), and in mainland China Google is blocked
function pushHardHere() {
  const huawei = /HUAWEI|HarmonyOS|HuaweiBrowser|HMSCore/i.test(navigator.userAgent);
  let china = false;
  try {
    china = ["Asia/Shanghai", "Asia/Urumqi", "Asia/Chongqing", "Asia/Harbin", "Asia/Kashgar"].includes(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch (problem) {
    // (fine)
  }
  return huawei ? "huawei" : china ? "china" : "";
}
const keepOpenWords = "Calls and messages still reach you while Sunrise is open: it rings and pops up there.";
function pushHardWords(why) {
  return why === "huawei"
    ? "Many Huawei phones can't get notifications from websites (they don't have Google's services, which websites' notifications use). " + keepOpenWords
    : "In mainland China, notifications from websites often can't arrive (they use Google's or Apple's services). " + keepOpenWords;
}

// Can this device have notifications? "" = yes, or why not
function notificationsProblem() {
  if (!PUSH_PUBLIC_KEY) return "Notifications aren't set up on the server yet (docs/SETUP-ONLINE.md, step 6).";
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    if (apple) return "On iPhone and iPad: first add Sunrise to your Home Screen (Share → Add to Home Screen), then open it from there and turn them on.";
    if (pushHardHere()) return pushHardWords(pushHardHere());
    return "This browser can't show notifications. " + keepOpenWords;
  }
  return "";
}

// This device's notification address (or null)
async function thisDevicePush() {
  if (notificationsProblem()) return null;
  const helper = await navigator.serviceWorker.getRegistration();
  return helper ? helper.pushManager.getSubscription() : null;
}
// Are they on, for whoever is logged in?
async function notificationsOn() {
  return !!(await thisDevicePush()) && Notification.permission === "granted" && localStorage.getItem(PUSH_USER) === currentUser.id;
}

// The Notifications part of the Account window
async function showNotifyState(message) {
  const status = document.getElementById("notifyStatus");
  const button = document.getElementById("notifyButton");
  const problem = notificationsProblem();
  button.style.display = problem ? "none" : "";
  if (problem) {
    status.textContent = problem;
    return;
  }
  if (Notification.permission === "denied") {
    status.textContent =
      "Notifications are blocked for Sunrise in this browser. Allow them in the site settings (the icon left of the address), then try again.";
    button.style.display = "none";
    return;
  }
  const on = await notificationsOn();
  button.textContent = on ? "Turn off" : "Turn on";
  button.dataset.on = on ? "yes" : "no";
  let trouble = false;
  try {
    trouble = !on && localStorage.getItem(PUSH_TROUBLE) === "yes";
  } catch (problem) {
    // (fine)
  }
  status.textContent =
    message ||
    (on
      ? "On for this device: you'll get an alert for new messages (not for muted chats), and calls ring here even when Sunrise is closed."
      : trouble
        ? "Notifications couldn't be turned on on this phone last time. " + keepOpenWords + " (You can try again.)"
        : "Off for this device. Turn them on to get messages and calls when Sunrise is closed." +
          (pushHardHere() ? " " + pushHardWords(pushHardHere()).replace(keepOpenWords, "If it doesn't work, Sunrise still rings and pops up while it's open.") : ""));
}
function rememberPushTrouble(yes) {
  try {
    if (yes) localStorage.setItem(PUSH_TROUBLE, "yes");
    else localStorage.removeItem(PUSH_TROUBLE);
  } catch (problem) {
    // (fine)
  }
}

// ----- On unless you turn them off -----
// Notifications are on for everyone unless they turned them off on this
// device. Browsers only ask "Allow notifications?" after a tap (iPhones
// insist), so: already allowed? They're turned on when you log in. Not
// asked yet? Your first tap in Sunrise asks (once per device)
const PUSH_OFF = "sunrise-push-off"; // people who turned them off here (ids)
const PUSH_ASKED = "sunrise-push-asked"; // people we've asked here (ids)
function pushIdList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(list) ? list : [];
  } catch (problem) {
    return [];
  }
}
function setPushIdListed(key, id, yes) {
  const list = pushIdList(key).filter((x) => x !== id);
  if (yes) list.push(id);
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (problem) {
    // (private browsing: fine)
  }
}
async function notificationsByDefault() {
  if (!currentUser || notificationsProblem() || pushIdList(PUSH_OFF).includes(currentUser.id)) return;
  if (Notification.permission === "denied" || (await notificationsOn())) return;
  const who = currentUser.id;
  if (Notification.permission === "granted") {
    await turnOnNotifications().catch(function () {});
    return;
  }
  if (pushIdList(PUSH_ASKED).includes(who)) return; // (asked before: Account → Notifications)
  const firstTap = async function () {
    document.removeEventListener("click", firstTap, true);
    if (!currentUser || currentUser.id !== who) return;
    setPushIdListed(PUSH_ASKED, who, true);
    await turnOnNotifications().catch(function () {});
  };
  document.addEventListener("click", firstTap, true);
}

async function toggleNotifications() {
  const button = document.getElementById("notifyButton");
  button.disabled = true;
  try {
    // (turned off on purpose: they stay off here until you turn them on)
    setPushIdListed(PUSH_OFF, currentUser.id, button.dataset.on === "yes");
    if (button.dataset.on === "yes") {
      await turnOffNotifications();
      await showNotifyState();
    } else await turnOnNotifications();
  } catch (problem) {
    await showNotifyState("Couldn't change that: " + friendlyError(problem));
  }
  button.disabled = false;
}

// The key in the form the browser wants (bytes)
function pushKeyBytes() {
  const text = PUSH_PUBLIC_KEY.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(text + "===".slice((text.length + 3) % 4)), (c) => c.charCodeAt(0));
}

async function turnOnNotifications() {
  document.getElementById("notifyStatus").textContent = "Asking your browser…";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    await showNotifyState(permission === "denied" ? "" : "Not turned on (the browser asked, and it wasn't allowed).");
    return;
  }
  await navigator.serviceWorker.register("sw.js");
  const helper = await navigator.serviceWorker.ready;
  let device = await helper.pushManager.getSubscription();
  // Made with an older key? Start again with the new one
  const key = device && device.options.applicationServerKey;
  if (key && btoa(String.fromCharCode(...new Uint8Array(key))) !== btoa(String.fromCharCode(...pushKeyBytes()))) {
    await device.unsubscribe();
    device = null;
  }
  if (!device) device = await subscribeThisDevice(helper);
  await Server.savePushDevice(device.toJSON());
  rememberPushTrouble(false);
  localStorage.setItem(PUSH_USER, currentUser.id);
  await showNotifyState();
}

// Ask the browser's notification service for this device's address.
// Sometimes it can't reach it ("push service error"): wait a moment and
// try once more, then explain
async function subscribeThisDevice(helper) {
  const options = { userVisibleOnly: true, applicationServerKey: pushKeyBytes() };
  try {
    return await helper.pushManager.subscribe(options);
  } catch (problem) {
    if (!/push service|AbortError/i.test(String(problem && (problem.message || problem.name)))) throw problem;
    await new Promise((r) => setTimeout(r, 1500));
    try {
      return await helper.pushManager.subscribe(options);
    } catch (again) {
      rememberPushTrouble(true);
      const why = pushHardHere();
      if (why) throw new Error("Sorry, this phone couldn't reach its notification service. " + pushHardWords(why));
      throw new Error(
        "Sorry, this browser couldn't reach its notification service. Try again in a minute, or try Chrome " +
          "(Edge and Opera sometimes have this problem). Private (InPrivate / Incognito) windows can't have notifications. " +
          "(Phones without Google's services, like many Huawei phones, can't get them at all.) " +
          keepOpenWords,
      );
    }
  }
}

async function turnOffNotifications() {
  const device = await thisDevicePush();
  localStorage.removeItem(PUSH_USER);
  if (!device) return;
  await Server.removePushDevice(device.endpoint).catch(function () {
    // offline: the server forgets it next time it tries to send to it
  });
  await device.unsubscribe().catch(function () {});
}

// Logging in: if they were on for you on this device, make sure the
// server still has this device's address (browsers sometimes change it)
async function refreshNotifications() {
  try {
    if (await notificationsOn()) {
      await Server.savePushDevice((await thisDevicePush()).toJSON());
      showPushLostNote(false);
      return;
    }
    // You turned them on here, but the phone switched them off by itself
    // (iPhones do that if alerts ever came without showing anything; and
    // the phone may have forgotten its address). Turn them on again
    if (notificationsProblem() || localStorage.getItem(PUSH_USER) !== currentUser.id) return;
    if (Notification.permission === "denied") {
      showPushLostNote(true, "blocked");
      return;
    }
    if (Notification.permission !== "granted") {
      showPushLostNote(true);
      return;
    }
    const helper = await navigator.serviceWorker.ready;
    let device = await helper.pushManager.getSubscription();
    if (!device) device = await helper.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes() });
    await Server.savePushDevice(device.toJSON());
    showPushLostNote(false);
  } catch (problem) {
    // (couldn't turn them on again by itself: some phones need a tap)
    if (localStorage.getItem(PUSH_USER) === (currentUser && currentUser.id)) showPushLostNote(true);
  }
}
// A banner at the top: "Your phone turned off Sunrise's notifications" with a
// button to turn them on again (a tap is what the phone needs)
function showPushLostNote(show, why) {
  let note = document.getElementById("pushLostNote");
  if (!show) {
    if (note) note.remove();
    return;
  }
  if (!note) {
    note = document.createElement("div");
    note.id = "pushLostNote";
    note.setAttribute("role", "alert");
    document.body.appendChild(note);
  }
  note.textContent = "";
  const words = document.createElement("span");
  words.textContent =
    why === "blocked"
      ? "Notifications for Sunrise are blocked on this device, so you won't hear messages and calls when Sunrise is closed. Allow them in your phone's settings (Settings → Notifications → Sunrise)."
      : "Your phone turned off Sunrise's notifications, so you won't hear messages and calls when Sunrise is closed.";
  note.appendChild(words);
  if (why !== "blocked") {
    const again = document.createElement("button");
    again.id = "pushLostButton";
    setIconLabel(again, "bell", "Turn them on again");
    again.addEventListener("click", async function () {
      again.disabled = true;
      try {
        await turnOnNotifications();
        if (await notificationsOn()) showPushLostNote(false);
        else again.disabled = false;
      } catch (problem) {
        words.textContent = friendlyError(problem);
        again.disabled = false;
      }
    });
    note.appendChild(again);
  }
  const close = document.createElement("button");
  close.className = "roundButton";
  close.title = "Not now";
  close.setAttribute("aria-label", "Not now");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", () => note.remove());
  note.appendChild(close);
}
// (checked again whenever you come back to Sunrise)
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && currentUser) refreshNotifications();
});
// Logging out: no more alerts for this account on this device
async function notificationsLogOut() {
  try {
    if (localStorage.getItem(PUSH_USER)) await turnOffNotifications();
  } catch (problem) {
    // never mind
  }
}

// Tapping a notification while Sunrise is open: show that chat
async function openChatFromNotification(chatId) {
  if (!currentUser || typeof chatId !== "string") return;
  if (appMode !== "chat") showChatApp();
  showChatTab("chats");
  await openChat(chatId);
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.addEventListener("message", function (event) {
    if (event.data && event.data.openChat) openChatFromNotification(event.data.openChat);
  });
