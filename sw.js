// Sunrise's offline helper (a "service worker"). The browser runs it in the
// background once Sunrise is opened from the website. It keeps copies of
// Sunrise's own files (the page, css, js, icons) so Sunrise opens quickly,
// and even starts without the internet.
// It never touches your account's data: everything to and from the
// Supabase server goes straight to the internet, as usual.

const CACHE = "sunrise-files";

// ----- Two homes: GitHub Pages and Cloudflare Pages -----
// Cloudflare Pages sends "hello.html" on to "hello" (no .html). A copy of a
// page that came through that kind of redirect can't be shown as a page
// (browsers refuse it), so a clean copy is kept instead. On GitHub Pages
// nothing is redirected, so nothing changes there.
async function cleanCopy(response) {
  if (!response || !response.redirected) return response;
  return new Response(await response.blob(), { status: response.status, statusText: response.statusText, headers: response.headers });
}
// The page itself: an address that ends in .html or / , or has no file
// ending at all (Cloudflare's "hello")
function isPageAddress(url) {
  return url.pathname.endsWith(".html") || url.pathname.endsWith("/") || !/\.[a-z0-9]+$/i.test(url.pathname);
}
// No internet: the saved page (this address, the same without ?app=…, or
// Sunrise's page under either of its names)
async function savedPage(request) {
  const saved =
    (await caches.match(request)) ||
    (await caches.match(request, { ignoreSearch: true })) ||
    (await caches.match("hello.html")) ||
    (await caches.match("hello"));
  return cleanCopy(saved);
}

self.addEventListener("install", function (event) {
  self.skipWaiting(); // (use the newest helper straight away)
  event.waitUntil(saveSunrise());
});

// Save all of Sunrise straight away (not just the files you've opened so
// far), so an installed Sunrise works offline from the very first time:
// the page, every css and js file it lists (with its version), the icons
// and the manifest. Also run when the page says there's a new version
// (theme.js), so the new files are ready offline too.
async function saveSunrise() {
  try {
    const cache = await caches.open(CACHE);
    const fetched = await fetch("hello.html", { cache: "no-store" });
    if (!fetched.ok) return;
    const page = await cleanCopy(fetched);
    const html = await page.clone().text();
    await cache.put("hello.html", page.clone());
    // (Cloudflare: also under the address it was sent on to, "hello")
    if (fetched.redirected) await cache.put(fetched.url, page);
    const files = new Set(["manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"]);
    for (const found of html.matchAll(/(?:src|href)="((?:css|js)\/[^"?]+\?v=[^"]+)"/g)) files.add(found[1]);
    const saved = new Set((await cache.keys()).map((r) => r.url));
    await Promise.all(
      [...files].map(async function (file) {
        const url = new URL(file, self.location.href).href;
        if (saved.has(url)) return; // (already saved: versioned files never change)
        try {
          await cache.add(url);
        } catch (problem) {
          // (one file didn't come: it's saved the first time it's used instead)
        }
      }),
    );
    // Forget older versions of the same files (so the copies don't pile up)
    const wanted = new Map([...files].map((f) => [new URL(f, self.location.href).pathname, new URL(f, self.location.href).href]));
    for (const old of await cache.keys()) {
      const href = wanted.get(new URL(old.url).pathname);
      if (href && href !== old.url) await cache.delete(old);
    }
  } catch (problem) {
    // (no internet while installing: files are saved as they're used)
  }
}
self.addEventListener("message", function (event) {
  if (event.data && event.data.saveSunrise) event.waitUntil(saveSunrise());
});
self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const ours = url.origin === self.location.origin;
  const helper =
    url.href.startsWith("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@") ||
    url.origin === "https://fonts.googleapis.com" || // (the extra text fonts)
    url.origin === "https://fonts.gstatic.com";
  if (!ours && !helper) return; // (not one of Sunrise's files: leave it alone)

  // The page itself: always try the newest first (so changes show up),
  // and use the saved copy when there's no internet
  if (ours && (request.mode === "navigate" || isPageAddress(url))) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response.ok) {
            cleanCopy(response.clone()).then(function (copy) {
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            });
          }
          return response;
        })
        .catch(function () {
          return savedPage(request).then((saved) => saved || Response.error());
        }),
    );
    return;
  }

  // Everything else has a version in its address (like canvas.js?v=…), so
  // a saved copy is always right. Not saved yet? Fetch it and save it
  event.respondWith(
    caches.match(request).then(function (saved) {
      if (saved) return saved;
      return fetch(request).then(function (response) {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(async function (cache) {
            await cache.put(request, copy);
            // Forget older versions of the same file (so the copies don't pile up)
            for (const old of await cache.keys()) {
              const oldUrl = new URL(old.url);
              if (oldUrl.pathname === url.pathname && oldUrl.href !== url.href && old.url !== request.url) cache.delete(old);
            }
          });
        }
        return response;
      });
    }),
  );
});

// ===== Notifications =====
// The server sent an alert: a new message, or a call. If you're already
// looking at Sunrise, it's still shown (browsers insist), but messages
// from the same chat replace each other instead of piling up.
self.addEventListener("push", function (event) {
  let alert = {};
  try {
    alert = event.data ? event.data.json() : {};
  } catch (problem) {
    // (not ours, or garbled: show a plain one)
  }
  const chat = typeof alert.chat === "string" ? alert.chat : "";
  if (alert.type === "call" && typeof alert.call === "string") {
    event.waitUntil(ringForCall(alert, chat));
    return;
  }
  if ((alert.type === "callEnd" || alert.type === "callStop") && typeof alert.call === "string") {
    event.waitUntil(callIsOver(alert, chat));
    return;
  }
  event.waitUntil(
    quietNow().then(function (quiet) {
      return self.registration.showNotification(String(alert.title || "Sunrise"), {
        body: String(alert.body || "New message"),
        icon: "icons/icon-192.png",
        badge: "icons/icon-192.png",
        tag: "chat-" + chat, // (one per chat)
        renotify: !quiet, // (a new message beeps and buzzes, even if the chat's last one is still showing)
        silent: quiet, // (quiet hours: it comes, without a sound or buzz)
        data: { chat: chat },
      });
    }),
  );
});

// ----- Quiet hours (Settings → Feel, settings.js) -----
// The page keeps a little note: { on, from: "21:00", to: "07:00" }.
// In those hours (this device's clock) alerts come without a sound or
// buzz, and calls don't ring
async function quietNow() {
  try {
    const cache = await caches.open("sunrise-quiet");
    const saved = await cache.match("quiet-hours");
    if (!saved) return false;
    const note = await saved.json();
    if (!note || !note.on || !/^\d\d:\d\d$/.test(note.from) || !/^\d\d:\d\d$/.test(note.to)) return false;
    const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const d = new Date();
    const now = d.getHours() * 60 + d.getMinutes();
    const from = minutes(note.from);
    const to = minutes(note.to);
    if (from === to) return true;
    return from < to ? now >= from && now < to : now >= from || now < to;
  } catch (problem) {
    return false;
  }
}

// ----- Calls -----
// A friend is calling: a notification with Answer and Decline that rings
// (the phone's notification sound and buzzing) every few seconds, like a
// phone call, until you answer, say no, swipe it away, or they hang up.
// If Sunrise is open in front of you, Sunrise rings by itself instead.
const ringing = new Map(); // call id -> still ringing?
const apple = /iPhone|iPad|iPod|Macintosh/.test(self.navigator.userAgent) && !/Chrome|Android/.test(self.navigator.userAgent);
function wait(ms) {
  return new Promise((done) => setTimeout(done, ms));
}
async function sunriseInFront() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return windows.some((w) => w.focused && w.visibilityState === "visible");
}
async function ringForCall(alert, chat) {
  // (Sunrise open in front of you shows the call itself. But iPhones and
  // iPads insist that every alert shows something, or they switch
  // Sunrise's alerts off: so there it always shows)
  if (!apple && (await sunriseInFront())) return;
  const quiet = await quietNow();
  const id = alert.call;
  const tag = "call-" + id;
  const title = String(alert.title || "Sunrise call");
  const options = {
    body: String(alert.body || "Calling you…"),
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    tag: tag,
    renotify: !quiet, // (rings again each time)
    silent: quiet, // (quiet hours: it shows, but doesn't ring)
    requireInteraction: true, // (stays until you do something)
    vibrate: quiet ? [] : [700, 300, 700, 300, 700, 300, 700],
    actions: [
      { action: "answer", title: alert.video ? "Answer (video)" : "Answer" },
      { action: "decline", title: "Decline" },
    ],
    data: { chat: chat, call: id, decline: alert.decline || null },
  };
  ringing.set(id, true);
  await self.registration.showNotification(title, options);
  if (apple || quiet) return; // (iPhone and iPad ring once: they don't allow more. Quiet hours: no ringing again)
  // Ring again every 4 seconds, for up to 40 seconds
  const until = Date.now() + 40000;
  while (Date.now() < until) {
    await wait(4000);
    if (!ringing.get(id)) return;
    const showing = await self.registration.getNotifications({ tag: tag });
    if (showing.length === 0) break; // (swiped away)
    await self.registration.showNotification(title, options);
  }
  ringing.delete(id);
}
// The call stopped ringing: they hung up (a "Missed call" note), or you
// answered or said no on another device (the ringing just stops)
async function callIsOver(alert, chat) {
  ringing.delete(alert.call);
  for (const note of await self.registration.getNotifications({ tag: "call-" + alert.call })) note.close();
  if (alert.type === "callEnd")
    await self.registration.showNotification(String(alert.title || "Missed call"), {
      body: String(alert.body || "Missed call"),
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      tag: "chat-" + chat, // (the chat's "Missed call" message replaces it)
      silent: true,
      data: { chat: chat },
    });
  // Answered or declined (maybe on another device): every alert must show
  // something (iPhones and iPads switch Sunrise's alerts off otherwise), so
  // a quiet "Call ended" note replaces the ringing one. (Not when you're
  // looking at Sunrise on a computer or Android: it's not needed there)
  else if (apple || !(await sunriseInFront()))
    await self.registration.showNotification("Call ended", {
      body: "The call was answered or ended.",
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      tag: "call-" + alert.call,
      silent: true,
      data: { chat: chat },
    });
}

// Tapping an alert: open that chat (in an open Sunrise window if there is
// one). For a call: Answer opens Sunrise and answers; Decline tells the
// caller "can't talk right now"; tapping the alert itself shows the call
self.addEventListener("notificationclick", function (event) {
  const note = event.notification;
  note.close();
  const data = note.data || {};
  const chat = data.chat || "";
  if (data.call) ringing.delete(data.call);
  if (data.call && event.action === "decline") {
    event.waitUntil(declineCall(data.decline));
    return;
  }
  const message = data.call ? { openCall: data.call, answer: event.action === "answer", openChat: chat } : { openChat: chat };
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
      for (const window of windows) {
        if (new URL(window.url).origin !== self.location.origin) continue;
        window.postMessage(message);
        return window.focus();
      }
      let address = "hello.html?app=chat" + (chat ? "&chat=" + encodeURIComponent(chat) : "");
      if (data.call) address += "&call=" + encodeURIComponent(data.call) + (event.action === "answer" ? "&answer=1" : "");
      return self.clients.openWindow(new URL(address, self.registration.scope).href);
    }),
  );
});
// Swiped the call away: it just stops ringing (like ignoring a call)
self.addEventListener("notificationclose", function (event) {
  const data = event.notification.data || {};
  if (data.call) ringing.delete(data.call);
});

// "Decline" without opening Sunrise: the server tells the caller. (The
// alert carries a one-off pass for this call only, made by the server)
async function declineCall(decline) {
  if (!decline || typeof decline.url !== "string" || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/send-notifications$/.test(decline.url)) return;
  try {
    await fetch(decline.url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ decline: decline }),
    });
  } catch (problem) {
    // (offline: the caller hears "didn't answer" after a while instead)
  }
}
