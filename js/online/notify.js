// Notifications: an alert for new chat messages, even when Sunrise is
// closed. You turn them on for each device in Account → Notifications.
//
// How it works: the browser gives this device a private address (a
// "subscription"). Sunrise saves it in your account. When someone sends
// you a message, the server's "send-notifications" function sends an
// alert to that address, and sw.js (the background helper) shows it.
// Setting up the server part: docs/SETUP-ONLINE.md, step 6.

const PUSH_USER = "sunrise-push-user"; // who turned them on, on this device

// Can this device have notifications? "" = yes, or why not
function notificationsProblem() {
  if (!PUSH_PUBLIC_KEY) return "Notifications aren't set up on the server yet (docs/SETUP-ONLINE.md, step 6).";
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    if (apple) return "On iPhone and iPad: first add Sunrise to your Home Screen (Share → Add to Home Screen), then open it from there and turn them on.";
    return "This browser can't show notifications.";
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
  status.textContent =
    message || (on
      ? "On for this device: you'll get an alert for new messages (not for muted chats), and calls ring here even when Sunrise is closed."
      : "Off for this device. Turn them on to get messages and calls when Sunrise is closed.");
}

async function toggleNotifications() {
  const button = document.getElementById("notifyButton");
  button.disabled = true;
  try {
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
      throw new Error(
        "Sorry, this browser couldn't reach its notification service. Try again in a minute, or try Chrome " +
          "(Edge and Opera sometimes have this problem). Private (InPrivate / Incognito) windows can't have notifications.",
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
    if (!(await notificationsOn())) return;
    await Server.savePushDevice((await thisDevicePush()).toJSON());
  } catch (problem) {
    // never mind: try again next time
  }
}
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
