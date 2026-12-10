// Settings follow your account; changing your display name (A sam, B alex)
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

const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const PEw = (w, type, x, y) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
function drawOn(w, points) {
  const ink = w.document.querySelector(".padInk"); const r = ink.getBoundingClientRect();
  const at = ([x, y]) => [r.left + (x * r.width) / 800, r.top + (y * r.height) / 600];
  ink.dispatchEvent(PEw(w, "pointerdown", ...at(points[0])));
  for (const p of points.slice(1)) ink.dispatchEvent(PEw(w, "pointermove", ...at(p)));
  ink.dispatchEvent(PEw(w, "pointerup", ...at(points[points.length - 1])));
}
const inkAt = (w, x, y) => w.document.querySelector(".padInk").getContext("2d").getImageData(x, y, 1, 1).data[3] > 0;
const feed = (w) => $(w, "guessFeed").textContent;
async function guessIt(w, words) { $(w, "guessInput").value = words; $(w, "guessInput").form.requestSubmit(); await wait(300); }
const css = (w, prop) => w.getComputedStyle(w.document.documentElement).getPropertyValue(prop).trim();
async function login(w, name, pw) {
  ev(w, "showLoginMode('login')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw);
  submit(w, "loginForm"); await wait(600);
}
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message"); await wait(300);
    await B.eval("refreshChats")();
    // ===== Display name =====
    ev(A, "openAccountDialog()"); await wait(100);
    check($(A, "displayNameInput").value === "Sam" && /username \(sam\)/.test(text(A, "nameAbout")), "Account: Display name 'Sam' (username sam stays the same)");
    fill(A, "displayNameInput", "   "); submit(A, "nameForm"); await wait(100);
    check(/Type a name/.test(text(A, "accountMessage")), "an empty name is refused");
    fill(A, "displayNameInput", "  Sammy   the   Artist "); submit(A, "nameForm"); await wait(400);
    check(S.users.find((u) => u.username === "sam").display_name === "Sammy the Artist" && /Everyone now sees you as Sammy the Artist/.test(text(A, "accountMessage")), "saved: 'Sammy the Artist' (extra spaces tidied)");
    check(/Sammy the Artist \(username: sam\)/.test(text(A, "accountWho")) && ev(A, "currentUser.displayName") === "Sammy the Artist", "…shown in Account straight away");
    ev(A, "document.getElementById('accountDialog').close()");
    await A.eval("showApps")(); await wait(100);
    check(text(A, "navUserName") === "Sammy the Artist", "…and 'Sammy the Artist' in the menu (Me)");
    check(/Sam/.test(ev(B, "nameOf(" + JSON.stringify(ev(A, "currentUser.id")) + ")")), "(Alex knew him as Sam)");
    await B.eval("refreshChats")(); await wait(300);
    check(/Sammy the Artist/.test(ev(B, "chatTitle(chats[0])")), "Alex sees the new name in his chats");
    // ===== Settings follow the account =====
    ev(A, "openAccountDialog(); showAccountTab('Settings')"); await wait(100);
    check(/same on every device/.test(text(A, "accountPaneSettings")), "Settings say they're kept with your account");
    check(A.document.querySelectorAll("#pageSwatches .swatch").length === 10 && A.document.querySelectorAll("#fontChoices button").length === 5, "new: Background (9 colours + any colour) and Font (5)");
    A.document.querySelector('#accountPaneSettings .settingSwatches .swatch[data-value="#e64980"]').click();
    A.document.querySelector('#pageSwatches .swatch[data-value="#d0ebff"]').click();
    A.document.querySelector('#fontChoices button[data-value="rounded"]').click();
    A.document.querySelector('#accountPaneSettings .settingChoices button[data-value="dark"]').click();
    check(/Fredoka/.test(A.getComputedStyle(A.document.body).fontFamily), "font: Rounded (Fredoka)");
    check(A.document.documentElement.dataset.theme === "dark", "dark");
    ev(A, "document.documentElement.dataset.theme = 'light'");
    check(/hsl\(20[0-9]|rgb\(2[34]\d, 2[45]\d, 25[0-5]\)/.test(css(A, "--sr-bg")) || css(A, "--sr-bg") !== "#f7f7fb", "background: sky (" + css(A, "--sr-bg") + ")");
    ev(A, "showTheme()");
    check(await until(() => S.settings && S.settings[ev(A, "currentUser.id")] && S.settings[ev(A, "currentUser.id")].accent === "#e64980", 3000), "sent to Sam's account");
    const saved = S.settings[ev(A, "currentUser.id")];
    check(saved.page === "#d0ebff" && saved.font === "rounded" && saved.theme === "dark", "…with the background, font and dark mode");
    ev(A, "document.getElementById('accountDialog').close()");
    // Sam logs in on another device (B): the same settings
    await ev(B, "logOut")(); await wait(300);
    B.localStorage.removeItem("sunrise-look"); B.localStorage.setItem("sunrise-theme", "light"); ev(B, "applySettingsLook(lookNow()); showTheme()");
    check(B.document.documentElement.dataset.theme === "light" && css(B, "--sr-coral").toLowerCase() === "#7860d8", "another device, not logged in: Sunrise's normal look");
    await login(B, "sam", "password1");
    check(await until(() => ev(B, "currentUser && currentUser.username") === "sam"), "Sam logs in on the other device");
    check(await until(() => B.document.documentElement.dataset.theme === "dark" && /Fredoka/.test(B.getComputedStyle(B.document.body).fontFamily)), "…and gets his settings: dark, Rounded font");
    check(JSON.parse(B.localStorage.getItem("sunrise-look")).accent === "#e64980" && css(B, "--sr-coral") !== "#7860d8", "…his pink main colour");
    // The sun/moon button counts too
    const savesBefore = S.settingSaves || 0;
    ev(B, "toggleTheme()");
    check(await until(() => S.settings[ev(B, "currentUser.id")].theme === "light" && (S.settingSaves || 0) > savesBefore, 3000), "the sun/moon button: light, kept with the account");
    // Back on the first device, later: it catches up
    ev(A, "localStorage.setItem('sunrise-theme', 'dark'); showTheme()"); // (the test's two "devices" share storage: give the first its own again)
    await ev(A, "loadAccountLook")();
    check(A.document.documentElement.dataset.theme === "light", "the first device catches up (light)");
    // Reset on one device: the account goes back to normal
    ev(B, "resetLook()");
    check(await until(() => S.settings[ev(B, "currentUser.id")].accent === "#7860d8" && S.settings[ev(B, "currentUser.id")].font === "sunrise", 3000), "Back to how Sunrise started: the account too");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
