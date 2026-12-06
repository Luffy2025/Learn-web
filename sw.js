// Sunrise's offline helper (a "service worker"). The browser runs it in the
// background once Sunrise is opened from the website. It keeps copies of
// Sunrise's own files (the page, css, js, icons) so Sunrise opens quickly,
// and even starts without the internet.
// It never touches your account's data: everything to and from the
// Supabase server goes straight to the internet, as usual.

const CACHE = "sunrise-files";

self.addEventListener("install", function () {
  self.skipWaiting(); // (use the newest helper straight away)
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
  if (request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("/")) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(function () {
          return caches.match(request).then((saved) => saved || caches.match("hello.html"));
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
// The server sent an alert (someone messaged you): show it. If you're
// already looking at Sunrise, it's still shown (browsers insist), but
// messages from the same chat replace each other instead of piling up.
self.addEventListener("push", function (event) {
  let alert = {};
  try {
    alert = event.data ? event.data.json() : {};
  } catch (problem) {
    // (not ours, or garbled: show a plain one)
  }
  const chat = typeof alert.chat === "string" ? alert.chat : "";
  event.waitUntil(
    self.registration.showNotification(String(alert.title || "Sunrise"), {
      body: String(alert.body || "New message"),
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      tag: "chat-" + chat, // (one per chat)
      data: { chat: chat },
    }),
  );
});

// Tapping the alert: open that chat (in an open Sunrise window if there is one)
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const chat = (event.notification.data && event.notification.data.chat) || "";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
      for (const window of windows) {
        if (new URL(window.url).origin !== self.location.origin) continue;
        window.postMessage({ openChat: chat });
        return window.focus();
      }
      const address = new URL("hello.html?app=chat" + (chat ? "&chat=" + encodeURIComponent(chat) : ""), self.registration.scope);
      return self.clients.openWindow(address.href);
    }),
  );
});
