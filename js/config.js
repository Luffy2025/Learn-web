// Sunrise's settings: where it lives on the internet.
// Change the address HERE, and only here: the QR code, the poster, the Share
// link and the "Sunrise has a new home" note all use it.
//
// (Cloudflare Pages can also set it without changing this file: an
// environment variable called SUNRISE_HOME, see tools/build-site.sh.)
// Supabase also needs the address: Authentication -> URL Configuration
// (docs/SETUP-ONLINE.md, step 4).

// Sunrise's home: the address everyone new should use
const sunriseHome = "https://sunriseonline.pages.dev/hello";

// Old addresses that still work for people who already use them (and the
// apps they installed). Only there, a note says where the home is now.
// (GitHub Pages: it may go private one day, then take it out of here.)
const sunriseOldHosts = ["luffy2025.github.io"];
