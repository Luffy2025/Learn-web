// Sunrise World phase 8: together: Alex visits Sam's island (from the ⋮ menu), they see each other move, a gesture, a visitor can't change anything, words filtered for visitors, Sam makes Alex a builder, taking turns, a builder's change arrives, "Nobody" closes it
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
const menuItem = (w, re) => [...w.document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent));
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
      server.myFunStats = async () => [{ messages_sent: 0, friends: 1, days: [], badges: [] }];
      server.earnBadge = async () => {};
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();

    // ----- Sam's island, with a sign -----
    await A.eval("openApp")("dashboard"); await wait(200);
    $(A, "worldCard").click();
    check(await until(() => ev(A, "worldWalk && worldShown"), 90000), "Sam opens My World");
    $(A, "worldBuildButton").click();
    await until(() => ev(A, "worldBuilder"));
    ev(A, "worldBuilder").pickTray({ id: "sunrise.sign", w: 1, ref: "w:Sam the poopyhead" });
    await ev(A, "worldBuilder").tapTile(18.5, 21.5);
    ev(A, "worldBuilder").pickTray(null);
    $(A, "worldBuildButton").click();
    check(await until(() => (A.parent.S.chunks || []).some((c) => c.data.objects.some((o) => o.ref === "w:Sam the poopyhead"))), "…puts up a sign (saved)");

    // ----- Alex visits -----
    await B.eval("openApp")("dashboard"); await wait(200);
    $(B, "worldCard").click();
    check(await until(() => ev(B, "worldWalk && worldShown"), 90000), "Alex opens My World (their own island)");
    $(B, "worldMore").click();
    await until(() => menuItem(B, /Visit a friend's island/));
    menuItem(B, /Visit a friend's island/).click();
    check(await until(() => $(B, "worldVisitDialog") && B.document.querySelectorAll("#worldVisitDialog [data-world]").length === 1 && /Sam/.test($(B, "worldVisitDialog").textContent)), "⋮ Visit a friend's island: Sam's island");
    B.document.querySelector("#worldVisitDialog [data-world]").click();
    check(await until(() => ev(B, "worldGame && worldGame.session === 'visiting' && worldNow.owner") === samId && ev(B, "worldWalk && worldShown"), 90000), "Alex is on Sam's island");
    check(/Sam's island/.test($(B, "worldWhose").textContent) && $(B, "worldName").readOnly, "…it says whose (and the name can't be changed)");
    check($(B, "worldBuildButton").hidden && $(B, "worldLook").hidden && $(B, "worldCoins").hidden, "…no Build, Your look or coins (a visitor)");
    check(ev(B, "worldShown.entries.some((e) => e.ref === 'w:Sam the *********')"), "…the sign's words through the filter (for a visitor)");

    // ----- They see each other -----
    check(await until(() => others(B).some((p) => p.id === samId && p.shown), 20000), "Alex sees Sam");
    check(await until(() => others(A).some((p) => p.id === alexId && p.shown), 20000), "Sam sees Alex");
    check(await until(() => /Here: Alex/.test($(A, "worldPeople").textContent) && /Here: Sam/.test($(B, "worldPeople").textContent)), "“Here: Alex” and “Here: Sam”");
    // Alex walks: Sam sees it
    const [bx, bz] = ev(B, "worldShown.toScene(15.5, 24.5)");
    ev(B, "worldWalk").goTo(bx, bz, 0);
    ev(B, "worldWalk").press(0, 1);
    for (let i = 0; i < 8; i++) ev(B, "worldWalk").tick(0, 0.05);
    ev(B, "worldWalk").press(0, 0);
    B.eval("worldSendWhereIAm")(true);
    const alexAt = ev(B, "worldWalk.spot()");
    check(await until(() => { const p = others(A).find((x) => x.id === alexId); return p && Math.abs(p.at.x - alexAt.x) < 0.01 && Math.abs(p.at.z - alexAt.z) < 0.01; }), "Alex walks: Sam sees Alex where Alex is (" + alexAt.x + ", " + alexAt.z + ")");
    check(others(A).find((x) => x.id === alexId).move === "Running_A", "…running");
    A.eval("worldSendWhereIAm")(true);
    const samAt = ev(A, "worldWalk.spot()");
    check(await until(() => { const p = others(B).find((x) => x.id === samId); return p && Math.abs(p.at.x - samAt.x) < 0.01; }), "…and Alex sees where Sam is");
    // a gesture
    await B.eval("worldGesture")("hi");
    check(await until(() => others(A).find((x) => x.id === alexId).bubble), "Alex waves (👋): Sam sees it");

    // ----- A visitor can't change anything -----
    let refused = "";
    try { const c = A.parent.S.chunks.find((x) => x.world === ev(B, "worldNow.id")); await B.eval("Server.saveChunk")(c.world, c.cx, c.cz, { v: 1, tiles: "s".repeat(256), objects: [] }, c.updated_at); } catch (e) { refused = e.message; }
    check(/security/.test(refused), "a visitor can't change Sam's island (even straight to the server)");
    await B.eval("worldEnterBuild")();
    check(ev(B, "worldMode") === "play" && !ev(B, "worldBuilder"), "…or go into Build");

    // ----- Sam makes Alex a builder -----
    $(A, "worldMore").click();
    await until(() => menuItem(A, /Visitors and builders/));
    menuItem(A, /Visitors and builders/).click();
    check(await until(() => $(A, "worldVisitorsDialog") && A.document.querySelector('#worldVisitorsDialog [data-builder="' + alexId + '"]')), "Sam: ⋮ Visitors and builders: Alex is there");
    A.document.querySelector('#worldVisitorsDialog [data-builder="' + alexId + '"]').click();
    check(await until(() => (A.parent.S.worldMembers || []).some((m) => m.member === alexId)), "…Alex can build now");
    A.document.querySelector("#worldVisitorsDialog .primary").click();
    // Alex comes again (now a builder)
    $(B, "worldMore").click();
    await until(() => menuItem(B, /Visit a friend's island/));
    menuItem(B, /Visit a friend's island/).click();
    await until(() => B.document.querySelector("#worldVisitDialog [data-world]") && /you can build/.test($(B, "worldVisitDialog").textContent));
    B.document.querySelector("#worldVisitDialog [data-world]").click();
    check(await until(() => ev(B, "worldGame && worldGame.canBuild && worldWalk") && !$(B, "worldBuildButton").hidden, 90000), "Alex: Build (a builder)");
    check(await until(() => others(A).some((p) => p.id === alexId && p.shown), 20000), "(Sam sees Alex again)");
    // taking turns
    $(B, "worldBuildButton").click();
    check(await until(() => ev(B, "worldBuilder")), "Alex builds…");
    check(await until(() => $(A, "worldBuildButton").classList.contains("wait")), "…Sam's Build waits (Alex's turn)");
    await A.eval("worldEnterBuild")();
    check(ev(A, "worldMode") === "play" && /Alex is building/.test($(A, "worldNote").textContent), "Sam tries: “Alex is building: you can build when they've finished”");
    ev(B, "worldBuilder").pickTray({ id: "nature.tree", w: 1 });
    await ev(B, "worldBuilder").tapTile(20.5, 24.5);
    ev(B, "worldBuilder").pickTray(null);
    $(B, "worldBuildButton").click();
    check(await until(() => (A.parent.S.chunks || []).some((c) => c.world === ev(A, "worldNow.id") && c.data.objects.some((o) => o.a === "nature.tree" && o.x === 4.5 && o.z === 8.5))), "Alex puts a tree on Sam's island (saved)");
    check(await until(() => ev(A, "worldShown && worldShown.entries.some((e) => e.a === 'nature.tree' && e.x === 20.5 && e.z === 24.5)"), 90000), "Sam sees Alex's tree arrive");
    check(await until(() => !$(A, "worldBuildButton").classList.contains("wait")), "…and Sam's turn to build again");

    // ----- stage F1: islands always open to friends: no "Nobody", a sentence; a builder still removed -----
    $(A, "worldMore").click();
    await until(() => menuItem(A, /Visitors and builders/));
    menuItem(A, /Visitors and builders/).click();
    await until(() => A.document.querySelector("#worldVisitorsDialog .worldVisitorsWho"));
    check(!A.document.querySelector('#worldVisitorsDialog [data-visitors="nobody"]') && /Your friends can visit your island\. To keep someone away, unfriend or block them\./.test(A.document.querySelector("#worldVisitorsDialog .worldVisitorsWho").textContent), "the Visitors window: no Nobody; your friends can always visit, said");
    A.document.querySelector('#worldVisitorsDialog [data-builder="' + alexId + '"]').click();
    check(await until(() => !(A.parent.S.worldMembers || []).length), "Alex isn't a builder now");
    A.document.querySelector("#worldVisitorsDialog .primary").click();
    check((await B.eval("Server.friendWorlds")()).length === 1, "Alex still finds Sam's island (friends can always visit)");
    $(B, "worldBack").click(); $(A, "worldBack").click(); await wait(300);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
