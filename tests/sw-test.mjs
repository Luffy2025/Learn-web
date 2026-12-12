// The offline helper (sw.js) with a pretend browser: Cloudflare Pages
// (hello.html is redirected to /hello) and GitHub Pages (no redirects).
// Run it with Node.js, from the project folder:  node tests/sw-test.mjs
// (It's not one of the Edge tests in run.ps1: a real offline helper can't
// be switched offline there.)
import fs from "fs";
import { fileURLToPath } from "url";
const code = fs.readFileSync(process.argv[2] || fileURLToPath(new URL("../sw.js", import.meta.url)), "utf8");
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log("FAIL:", n); } };
const PAGE = '<html><script src="js/a.js?v=1"></script></html>';

function makeWorld(base, redirects) {
  const store = new Map(); // url -> Response
  let online = true;
  const fetched = [];
  const key = (r) => new URL(typeof r === "string" ? r : r.url, base).href;
  const cache = {
    async put(r, res) { if (res.redirected) throw new Error("stored a redirected response"); store.set(key(r), res.clone()); },
    async match(r, o) { const k = key(r); if (store.has(k)) return store.get(k).clone(); if (o && o.ignoreSearch) { const bare = k.split("?")[0]; for (const [u, v] of store) if (u.split("?")[0] === bare) return v.clone(); } return undefined; },
    async keys() { return [...store.keys()].map((url) => ({ url })); },
    async add(r) { store.set(key(r), new Response("file")); },
    async delete(r) { store.delete(r.url || key(r)); },
  };
  const caches = { open: async () => cache, match: (r, o) => cache.match(r, o) };
  async function fakeFetch(r, opts) {
    const url = key(r);
    fetched.push(url);
    if (!online) throw new TypeError("offline");
    const u = new URL(url);
    const manual = typeof r === "object" && r.mode === "navigate";
    if (redirects && u.pathname.endsWith(".html")) {
      if (manual) return Object.defineProperty(new Response(null, { status: 200 }), "type", { value: "opaqueredirect" }) && { ok: false, type: "opaqueredirect", status: 0, redirected: false, clone() { return this; } };
      const res = new Response(PAGE, { headers: { "Content-Type": "text/html" } });
      Object.defineProperty(res, "redirected", { value: true });
      Object.defineProperty(res, "url", { value: u.origin + u.pathname.replace(/\.html$/, "") + u.search });
      return res;
    }
    return new Response(u.pathname.includes(".js") ? "js" : PAGE, { headers: { "Content-Type": "text/html" } });
  }
  const handlers = {};
  const self = { location: new URL(base + "sw.js"), addEventListener: (t, f) => (handlers[t] = f), skipWaiting() {}, clients: { claim() {}, matchAll: async () => [] }, registration: { scope: base, showNotification() {}, getNotifications: async () => [] }, navigator: { userAgent: "test" } };
  const fn = new Function("self", "caches", "fetch", "Response", code);
  fn(self, caches, fakeFetch, Response);
  async function request(path, mode) {
    const req = { url: new URL(path, base).href, method: "GET", mode: mode || "cors" };
    let answer = null;
    handlers.fetch({ request: req, respondWith: (p) => (answer = p) });
    return answer ? await answer : "not handled";
  }
  async function install() { let w; handlers.install({ waitUntil: (p) => (w = p) }); await w; }
  return { store, request, install, fetched, setOnline: (v) => (online = v) };
}

// ----- Cloudflare -----
const cf = makeWorld("https://sunriseonline.pages.dev/", true);
await cf.install();
const savedPage = cf.store.get("https://sunriseonline.pages.dev/hello.html");
ok(savedPage && !savedPage.redirected, "Cloudflare: the saved page is a clean copy (not a redirected one)");
ok(cf.store.has("https://sunriseonline.pages.dev/hello"), "Cloudflare: also saved as /hello");
ok(cf.store.has("https://sunriseonline.pages.dev/js/a.js?v=1"), "the page's files are saved too");
const online = await cf.request("hello.html", "navigate");
ok(online && online.type === "opaqueredirect", "online, opening hello.html: Cloudflare's redirect is passed on to the browser");
cf.setOnline(false);
const off1 = await cf.request("hello.html", "navigate");
ok(off1 && !off1.redirected && (await off1.text()) === PAGE, "offline, opening the installed app (hello.html): the saved page shows");
const off2 = await cf.request("hello?app=chat&chat=1", "navigate");
ok(off2 && !off2.redirected && (await off2.text()) === PAGE, "offline, a notification (hello?app=chat): the saved page shows");
cf.setOnline(true);
const before = cf.fetched.length;
await cf.request("/hello", "cors");
ok(cf.fetched.length === before + 1 && cf.fetched.at(-1) === "https://sunriseonline.pages.dev/hello", "the update check (/hello) asks the website, not the old saved copy");
await cf.request("/hello", "navigate");
ok(!cf.store.get("https://sunriseonline.pages.dev/hello").redirected, "(pages saved while opening them are clean too)");
const n2 = cf.fetched.length;
await cf.request("js/a.js?v=1", "cors");
ok(cf.fetched.length === n2, "versioned files still come from the saved copy (fast)");
const fonts = await cf.request("https://fonts.googleapis.com/css2?family=X", "cors");
ok(fonts !== "not handled" && cf.fetched.at(-1) === "https://fonts.googleapis.com/css2?family=X", "(font files: saved the same way as before)");

// ----- GitHub -----
const gh = makeWorld("https://luffy2025.github.io/Learn-web/", false);
await gh.install();
ok(gh.store.has("https://luffy2025.github.io/Learn-web/hello.html") && !gh.store.has("https://luffy2025.github.io/Learn-web/hello"), "GitHub: saved as hello.html, as before");
const g1 = await gh.request("hello.html?app=chat", "navigate");
ok(g1 && g1.ok, "GitHub, online: opens normally");
gh.setOnline(false);
const g2 = await gh.request("hello.html", "navigate");
ok(g2 && (await g2.text()) === PAGE, "GitHub, offline: the saved page shows, as before");
const g3 = await gh.request("hello.html?app=chat", "navigate");
ok(g3 && (await g3.text()) === PAGE, "GitHub, offline from a notification: the saved page shows");
gh.setOnline(true);
console.log(`passed ${pass}, failed ${fail}`);
