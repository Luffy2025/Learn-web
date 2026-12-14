// Family view, close friends, levels and banners (A sam: the grown-up, B alex: the child)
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
const text = (w, id) => ($(w, id) ? $(w, id).textContent : "");
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
(async () => {
  try {
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light");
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
    const alexUser = () => S.users.find((u) => u.id === alexId);

    // ----- Family view -----
    ev(B, "openAccountDialog()"); await wait(300);
    check($(B, "familySection") && /Family view/.test(text(B, "familySection")) && $(B, "familyMakeCode"), "Me → Account: Family view, Make a code for a grown-up");
    $(B, "familyMakeCode").click();
    check(await until(() => /^ABC\d+/.test(B.document.querySelector("#familyCode b").textContent)), "the child gets a code");
    const code = B.document.querySelector("#familyCode b").textContent;
    $(B, "accountDialog").close();
    ev(A, "openAccountDialog()"); await wait(300);
    fill(A, "familyCodeInput", "ZZZ999"); submit(A, "familyLinkForm");
    check(await until(() => /isn't right/.test(text(A, "familyNote"))), "a wrong code: says so");
    fill(A, "familyCodeInput", code.toLowerCase()); submit(A, "familyLinkForm");
    check(await until(() => (S.family || []).length === 1 && S.family[0].parent === samId && S.family[0].child === alexId), "the grown-up types it: linked");
    S.usage = [{ user: alexId, day: ev(A, "dayKey()"), minutes: 45 }];
    await A.eval("loadFamily")();
    check(await until(() => A.document.querySelector(".familyChild .familyBars") && /Alex/.test(A.document.querySelector(".familyChild").textContent)), "the grown-up sees Alex");
    check(await until(() => /45m/.test(A.document.querySelector(".familyBars").textContent) && /Sam \(@sam\)/.test(A.document.querySelector(".familyFriends").textContent)), "…time on Sunrise this week (45 minutes today) and their friends");
    const card = A.document.querySelector(".familyChild");
    card.querySelector(".familyBreak").value = "30";
    card.querySelector(".familyQuiet").value = "on";
    card.querySelector(".familyFrom").value = "8 pm"; card.querySelector(".familyTo").value = "7:00";
    card.querySelector(".familyRules").requestSubmit();
    check(await until(() => S.rules && S.rules[alexId] && S.rules[alexId].break_after === 30 && S.rules[alexId].quiet === true && S.rules[alexId].quiet_from === "20:00"), "set the break reminder (30 min) and quiet hours (8 pm to 7 am)");
    $(A, "accountDialog").close();
    await B.eval("loadFamily")();
    ev(B, "openAccountDialog()"); await wait(300);
    check(/Family view is on with Sam/.test(text(B, "familyOn")) && /can't read your messages/.test(text(B, "familyOn")) && /Only they can turn it off/.test(text(B, "familyOn")), "the child always sees it's on, and who with");
    check(!B.document.querySelector("#familySection .familyUnlink"), "(the child can't unlink)");
    check(ev(B, "breakLimit()") === 30 * 60000 && ev(B, "inQuietHours(null, new Date(2026, 0, 1, 21, 0))") && !ev(B, "inQuietHours(null, new Date(2026, 0, 1, 12, 0))"), "the child's break reminder and quiet hours follow the rules");
    ev(B, "showAccountTab('Settings')"); await wait(300);
    check([...$(B, "setting-breakAfter").querySelectorAll("button")].every((b) => b.disabled) && /Set by your family/.test($(B, "setting-breakAfter").parentElement.textContent), "Settings: the break reminder says Set by your family");
    $(B, "accountDialog").close();
    // Time is counted for a child
    ev(B, "countFamilyTime(5 * 60000)"); await wait(300);
    check((S.usage || []).some((u) => u.user === alexId && u.minutes >= 50), "a child's time on Sunrise is counted (5 more minutes)");
    ev(A, "openAccountDialog()"); await wait(300);
    await until(() => A.document.querySelector(".familyUnlink"));
    A.document.querySelector(".familyUnlink").click();
    check(await until(() => (S.family || []).length === 0), "the grown-up unlinks");
    $(A, "accountDialog").close();
    await B.eval("loadFamily")();
    check(ev(B, "breakLimit()") === 60 * 60000, "…and the child's own settings are back");

    // ----- Close friends -----
    let items = ev(A, "friendMenuItems")(alexId).map((i) => i.label);
    check(items.includes("Add to close friends"), "a friend's ⋮ menu: Add to close friends");
    ev(A, "friendMenuItems")(alexId).find((i) => i.label === "Add to close friends").action();
    check(await until(() => (S.close || []).some((c) => c.owner === samId && c.friend === alexId)), "added");
    check(ev(A, "friendMenuItems")(alexId).some((i) => i.label === "Take off close friends"), "…the menu says Take off close friends");
    const pic = (() => { const c = A.document.createElement("canvas"); c.width = 60; c.height = 40; const g = c.getContext("2d"); g.fillStyle = "#e64980"; g.fillRect(0, 0, 60, 40); return c.toDataURL("image/png"); })();
    S.drawings["00000000-0000-4000-8000-00000000c1f1"] = { id: "00000000-0000-4000-8000-00000000c1f1", owner: samId, title: "Secret", thumbnail: pic, state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    await A.eval("showHome")(); await wait(400);
    ev(A, "openFeedPicker()"); await wait(100);
    check($(A, "feedCloseOnly"), "Post a drawing: Only my close friends see it");
    $(A, "feedCloseOnly").checked = true;
    [...A.document.querySelectorAll("#feedPickList .profileArtChoice")].find((c) => /Secret/.test(c.textContent)).click();
    check(await until(() => (S.posts || []).some((p) => p.title === "Secret" && p.close_only)), "posted for close friends only");
    await B.eval("refreshFeed")(); await wait(200);
    check(B.document.querySelector("#feedList .feedCard .feedCloseTag"), "a close friend sees it (with a star)");
    ev(A, "friendMenuItems")(alexId).find((i) => i.label === "Take off close friends").action();
    await until(() => !(S.close || []).length);
    await B.eval("refreshFeed")(); await wait(200);
    check(!/Secret/.test(text(B, "feedList")), "taken off close friends: they don't see it");

    // ----- Levels and banners -----
    S.points = { [samId]: 700 };
    A.localStorage.setItem("sunrise-level-" + samId, "1");
    let toast = false; const realAppend = A.document.body.appendChild.bind(A.document.body);
    await A.eval("refreshLevel")(true); await wait(100);
    check(ev(A, "myLevel") === 5 && A.document.querySelector(".levelToast") && /level 5/.test(A.document.querySelector(".levelToast").textContent), "700 points: level 5 (Level up!)");
    check(/Level 5/.test(text(A, "badgeButton")), "the Badges card says Level 5");
    ev(A, "openProfileSettings()"); await wait(500);
    check([...A.document.querySelectorAll("#frameChoices button")].find((b) => b.dataset.value === "sparkle").disabled === false && [...A.document.querySelectorAll("#frameChoices button")].find((b) => b.dataset.value === "shimmer").disabled, "level 5: the Sparkle frame is unlocked, Shimmer isn't yet");
    $(A, "bannerPick").click(); await wait(200);
    [...A.document.querySelectorAll("#bannerChoices .profileArtChoice")].find((c) => /Secret/.test(c.textContent)).click();
    check(await until(() => S.users.find((u) => u.id === samId).banner && S.users.find((u) => u.id === samId).banner.startsWith("data:image/")), "Banner: pick a drawing");
    $(A, "accountDialog").close();
    ev(B, "peopleCheckedAt = 0"); await B.eval("learnPeople")([samId]);
    await B.eval("openProfile")(samId);
    check(await until(() => $(B, "profileBanner") && /url\("data:image\//.test($(B, "profileBanner").style.backgroundImage)), "a friend sees the banner on Sam's profile");
    const bannerBox = $(B, "profileBanner").getBoundingClientRect(), dialogBox = $(B, "profileDialog").getBoundingClientRect(), face = $(B, "profileAvatar").getBoundingClientRect();
    check(Math.abs(bannerBox.left - dialogBox.left) <= 2 && Math.abs(bannerBox.right - dialogBox.right) <= 2 && Math.abs(bannerBox.top - dialogBox.top) <= 2, "like Discord: the banner goes right across the top of the card");
    check(face.top < bannerBox.bottom && face.bottom > bannerBox.bottom, "…and the profile picture sits half over its bottom edge");
    { const img = new B.Image(); img.src = S.users.find((u) => u.id === samId).banner; await img.decode(); check(Math.abs(img.width / img.height - 3) < 0.05, "the banner is made 3 times as wide as it is tall (" + img.width + "×" + img.height + ")"); }
    check(/Lv 5/.test(text(B, "profileLevel")), "…and Sam's level");
    ev(B, "closeProfile()");
    // …and faintly behind Sam's chat, Friends row and the top of the chat (update 24)
    const chatId = await B.eval("Server.startDirectChat")(samId);
    await B.eval("refreshChats")(); await B.eval("openApp")("chat");
    await B.eval("loadFriendBanners")(true); await wait(200);
    const chatRow = [...B.document.querySelectorAll("#chatList .chatRow")].find((r) => /Sam/.test(r.textContent));
    check(chatRow && chatRow.classList.contains("rowBanner") && /url\("data:image/.test(chatRow.style.getPropertyValue("--row-banner")) && /linear-gradient.*url/.test(B.getComputedStyle(chatRow).backgroundImage), "Sam's banner shows faintly behind Sam's chat in the list");
    await B.eval("openChat")(chatId); await wait(300);
    check($(B, "chatHeader").classList.contains("rowBanner"), "…and behind the top of the chat");
    const friendRow = B.eval("personLine")(samId, "Sam", "sam");
    check(friendRow.classList.contains("rowBanner"), "…and behind Sam's row in Friends");
    check(![...B.document.querySelectorAll("#chatList .chatRow")].some((r) => !/Sam/.test(r.textContent) && r.classList.contains("rowBanner")), "(not behind chats with people who have no banner)");
    // No banner: their profile colour fills it
    await B.eval("openProfile")(alexId); await wait(400);
    check($(B, "profileBanner").style.backgroundImage === "" && /gradient|rgb/.test(B.getComputedStyle($(B, "profileBanner")).backgroundImage + B.getComputedStyle($(B, "profileBanner")).backgroundColor), "no banner: the colour fills it");
    ev(B, "closeProfile()");
    // Upload a photo for it (made the banner's shape)
    const photo = A.document.createElement("canvas"); photo.width = 1000; photo.height = 1000; photo.getContext("2d").fillStyle = "#228be6"; photo.getContext("2d").fillRect(0, 0, 1000, 1000);
    const made = await A.eval("bannerPicture")(photo);
    { const img = new A.Image(); img.src = made; await img.decode(); check(Math.abs(img.width / img.height - 3) < 0.05 && made.length < 190000, "Upload a photo: cut to the banner's shape (" + img.width + "×" + img.height + ")"); }
    const line = B.eval("personLine")(samId, "Sam", "sam");
    check(/Lv 5/.test(line.textContent), "the level shows by Sam's name");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
