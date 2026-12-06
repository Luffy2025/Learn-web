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
  const helper = url.href.startsWith("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@");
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
