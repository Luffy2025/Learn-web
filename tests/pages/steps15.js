// Drives two Drawlab windows: A (sam) and B (alex)
// Wait until something is true (checking every 50ms), or the time limit
// passes: much quicker than always waiting the longest time. (Only used
// before checks that something DOES happen; a check that something does
// NOT happen keeps its full wait)
const waitFor = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return; } catch (e) {} await new Promise((r) => setTimeout(r, 50)); } };
const out = document.getElementById("out");
const log = (...a) => (out.textContent += a.join(" ") + "\n");
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const A = document.getElementById("a").contentWindow;
const B = document.getElementById("b").contentWindow;
const ev = (w, code) => w.eval(code);
const $ = (w, id) => w.document.getElementById(id);
const fill = (w, id, v) => ($(w, id).value = v);
const submit = (w, id) => $(w, id).requestSubmit();
const text = (w, id) => $(w, id).textContent;
async function menu(w, container, label, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return false;
  dots.click(); await wait(50);
  const item = [...w.document.querySelectorAll(".popMenu button")].find((b) => b.textContent.includes(label));
  if (!item) { w.eval("closeMenu()"); return false; }
  item.click(); await wait(400); return true;
}
function menuLabels(w, container, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return "";
  dots.click();
  const l = [...w.document.querySelectorAll(".popMenu button")].map((b) => b.textContent).join("|");
  w.eval("closeMenu()");
  return l;
}
const lastMeta = (w) => { const m = [...w.document.querySelectorAll("#messageList [data-mine='1'] .metaLine")]; return m.length ? m[m.length - 1].textContent : ""; };
const buttonIn = (w, el, label) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(label));

async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
// Pretend browser notifications (a headless browser can't really get them)
function fakePush(w, permission) {
  w.eval(`
    window.perm = ${JSON.stringify(permission)}; window.devices = 0; window.unsubscribed = 0;
    Object.defineProperty(Notification, "permission", { get: () => perm, configurable: true });
    Notification.requestPermission = async () => { if (perm === "default") perm = "granted"; return perm; };
    window.fakeDevice = null;
    PushManager.prototype.getSubscription = async function () { return fakeDevice; };
    PushManager.prototype.subscribe = async function (options) {
      devices++;
      const endpoint = "https://fcm.googleapis.com/fcm/send/device" + devices;
      fakeDevice = { endpoint, options: { applicationServerKey: options.applicationServerKey.buffer },
        toJSON: () => ({ endpoint, keys: { p256dh: "pk" + devices, auth: "au" + devices } }),
        unsubscribe: async () => { unsubscribed++; fakeDevice = null; return true; } };
      return fakeDevice;
    };`);
}
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message");
    const chatId = ev(A, "openChatId");
    fill(A, "messageInput", "hi"); submit(A, "messageForm"); await wait(300);

    // ----- Not set up (no key in server.js) -----
    ev(B, "openAccountDialog()"); await wait(200);
    check(/aren't set up/.test(text(B, "notifyStatus")) && $(B, "notifyButton").style.display === "none", "no key yet: it says notifications aren't set up");
    ev(B, "document.getElementById('accountDialog').close()");

    // ----- Turn on / off -----
    fakePush(A, "default");
    ev(A, "openAccountDialog()"); await wait(300);
    check(/^Off for this device\./.test(text(A, "notifyStatus")) && text(A, "notifyButton") === "Turn on", "Account → Notifications: Off, with Turn on");
    $(A, "notifyButton").click(); await wait(1500);
    const samId = ev(A, "currentUser.id");
    check((S.push || []).length === 1 && S.push[0].user === samId && S.push[0].key === "pk1", "Turn on: the browser asks, and this device is saved to your account");
    check(/^On for this device/.test(text(A, "notifyStatus")) && text(A, "notifyButton") === "Turn off", "it says On, with Turn off");
    ev(A, "document.getElementById('accountDialog').close()"); ev(A, "openAccountDialog()"); await wait(300);
    check(/^On/.test(text(A, "notifyStatus")), "open Account again: still On");
    $(A, "notifyButton").click(); await wait(500);
    check(S.push.length === 0 && ev(A, "unsubscribed") === 1 && /^Off for this device\./.test(text(A, "notifyStatus")), "Turn off: forgotten by the server and the browser");
    $(A, "notifyButton").click(); await waitFor(() => S.push.length === 1 && S.push[0].endpoint.endsWith("device2"), 3200);
    check(S.push.length === 1 && S.push[0].endpoint.endsWith("device2"), "Turn on again: a fresh device address");
    ev(A, "document.getElementById('accountDialog').close()");

    // ----- Logging in again refreshes it; logging out turns it off -----
    S.push = []; // (pretend the server lost it)
    await ev(A, "refreshNotifications")(); await wait(100);
    check(S.push.length === 1 && S.push[0].user === samId, "logging in: this device is saved again if it was on");
    // ----- The phone switched them off by itself (iPhones do) -----
    ev(A, "fakeDevice = null"); S.push = [];
    await ev(A, "refreshNotifications")(); await waitFor(() => S.push.length === 1 && ev(A, "fakeDevice") !== null && !$(A, "pushLostNote"), 2000);
    check(S.push.length === 1 && ev(A, "fakeDevice") !== null && !$(A, "pushLostNote"), "the phone dropped Sunrise's address: turned on again by itself");
    ev(A, "fakeDevice = null; window.realSubscribe = PushManager.prototype.subscribe; PushManager.prototype.subscribe = async function () { throw new DOMException('needs a tap', 'NotAllowedError'); }");
    S.push = [];
    await ev(A, "refreshNotifications")(); await waitFor(() => $(A, "pushLostNote") && /turned off Sunrise's notifications/.test(text(A, "pushLostNote")) && $(A, "pushLostButton"), 2000);
    check($(A, "pushLostNote") && /turned off Sunrise's notifications/.test(text(A, "pushLostNote")) && $(A, "pushLostButton"), "…when it can't by itself: a banner says so, with a button");
    ev(A, "PushManager.prototype.subscribe = window.realSubscribe");
    $(A, "pushLostButton").click(); await wait(1200);
    check(!$(A, "pushLostNote") && S.push.length === 1, "'Turn them on again': on, and the banner goes");
    await ev(A, "logOut")(); await wait(500);
    check(S.push.length === 0 && ev(A, "localStorage.getItem('sunrise-push-user')") === null, "Log out: no more alerts for Sam on this device");

    // ----- Tapping an alert opens that chat -----
    fill(A, "loginName", "sam"); fill(A, "loginPassword", "password1"); ev(A, "showLoginMode('login')");
    fill(A, "loginName", "sam"); fill(A, "loginPassword", "password1");
    ev(A, `chatToOpen = ${JSON.stringify(chatId)}; setAppMode("draw")`);
    submit(A, "loginForm"); await waitFor(() => ev(A, "appMode") === "chat" && ev(A, "openChatId") === chatId && ev(A, "chatToOpen") === null, 4800);
    check(ev(A, "appMode") === "chat" && ev(A, "openChatId") === chatId && ev(A, "chatToOpen") === null, "opened from an alert (Sunrise was closed): the chat app, at that chat");
    await ev(A, "openApp")("draw"); await wait(300);
    A.navigator.serviceWorker.dispatchEvent(new A.MessageEvent("message", { data: { openChat: chatId } })); await waitFor(() => ev(A, "appMode") === "chat" && ev(A, "openChatId") === chatId, 2400);
    check(ev(A, "appMode") === "chat" && ev(A, "openChatId") === chatId, "tapped while Sunrise is open in Draw: switches to that chat");

    // ----- Blocked in the browser -----
    fakePush(A, "denied");
    ev(A, "openAccountDialog()"); await waitFor(() => /blocked/.test(text(A, "notifyStatus")) && $(A, "notifyButton").style.display === "none", 2000);
    check(/blocked/.test(text(A, "notifyStatus")) && $(A, "notifyButton").style.display === "none", "blocked in the browser: it says how to allow them");
    ev(A, "document.getElementById('accountDialog').close()");
    // ----- A phone that can't reach its notification service (like many Huawei phones) -----
    fakePush(A, "default");
    ev(A, "PushManager.prototype.subscribe = async function () { throw new DOMException('Registration failed - push service not available', 'AbortError'); }");
    ev(A, "Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 12; HarmonyOS; NOH-AN00) HuaweiBrowser/14.0 Mobile', configurable: true })");
    ev(A, "openAccountDialog()"); await wait(300);
    check(/Many Huawei phones can't get notifications/.test(text(A, "notifyStatus")) && $(A, "notifyButton").style.display !== "none", "a Huawei phone: Account warns before you try (you can still try)");
    $(A, "notifyButton").click(); await wait(2600);
    check(/couldn't reach its notification service/.test(text(A, "notifyStatus")) && /Huawei/.test(text(A, "notifyStatus")) && /still reach you while Sunrise is open/.test(text(A, "notifyStatus")), "it fails: says why (no Google services) and that Sunrise still rings while it's open");
    ev(A, "document.getElementById('accountDialog').close()"); ev(A, "openAccountDialog()"); await waitFor(() => /couldn't be turned on on this phone last time/.test(text(A, "notifyStatus")), 2000);
    check(/couldn't be turned on on this phone last time/.test(text(A, "notifyStatus")), "…and remembers it next time you open Account");
    ev(A, "document.getElementById('accountDialog').close()");
    // ----- Calls: backup connection helpers that aren't Google's -----
    const servers = JSON.stringify(ev(A, "callServers"));
    check(/google/.test(servers) && /cloudflare/.test(servers) && /miwifi/.test(servers), "calls: Google's connection helpers plus Cloudflare's and Xiaomi's (for China)");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
