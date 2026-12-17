// Sunrise World, two layers: everyone in the big world: Sam and Alex (not friends) both go Explore and meet in the town: each sees the other (near: within 60 tiles), with a name; Alex travels far off (another square km): they don't see each other any more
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
const until = async (fn, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
}
const others = (w) => ev(w, "worldTogether ? worldTogether.list() : []");
(async () => {
  try {
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.setItem("sunrise-theme", "light");
      w.localStorage.setItem("sunrise-world-quality", "low"); w.localStorage.removeItem("sunrise-world-camera");
      const server = ev(w, "Server");
      server.myFunStats = async () => [{ messages_sent: 0, friends: 0, days: [], badges: [] }];
      server.earnBadge = async () => {};
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    for (const w of [A, B]) {
      await w.eval("openApp")("dashboard"); await wait(200);
      $(w, "worldCard").click();
    }
    check(await until(() => ev(A, "worldWalk && worldShown") && ev(B, "worldWalk && worldShown"), 90000), "Sam and Alex (not friends) each open their own land");
    check(others(A).length === 0 && others(B).length === 0, "(at home, nobody else there)");
    for (const w of [A, B]) $(w, "worldTravel").click();
    check(await until(() => ev(A, "worldNow && worldGame.map.big && worldWalk") && ev(B, "worldNow && worldGame.map.big && worldWalk"), 90000), "both go Explore: the big world");
    check(await until(() => others(A).some((p) => p.id === alexId && p.name === "Alex") && others(B).some((p) => p.id === samId && p.name === "Sam"), 20000), "in the town, they see each other (names over their heads)");
    check(await until(() => /Near you: Alex/.test($(A, "worldPeople").textContent)), "Sam: \"Near you: Alex\"");
    // (Alex walks a little: Sam sees it)
    const before = others(A).find((p) => p.id === alexId).at;
    ev(B, "worldWalk.goNear(worldWalk.spot().x + 3, worldWalk.spot().z, 6)");
    check(await until(() => { const a = others(A).find((p) => p.id === alexId); return a && a.at && Math.abs(a.at.x - before.x) > 1; }, 10000), "Alex moves: Sam sees Alex move");
    // (Alex goes far off: to the world's west side, about 400 m away, another live square (the world is 1 × 1 km))
    await B.eval("(async () => { const s = worldShown; const [x, z] = s.toScene(-400, 16); await s.travel(x, z); worldWalk.goNear(x, z, 40); worldWalk.follow(); })()");
    check(await until(() => !others(A).some((p) => p.id === alexId), 20000), "Alex travels 400 m away, to another square: Sam doesn't see Alex any more");
    check(await until(() => !others(B).some((p) => p.id === samId), 20000), "…nor Alex Sam");
    for (const w of [A, B]) $(w, "worldBack").click();
    await wait(300);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
