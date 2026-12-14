// More on profiles (update 18): status, colour, who can see it and add you,
// online / last seen, ⋮ Report and Block, hearts on art, games, badges,
// friends you both have (A sam, B alex)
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
const open = (w, id) => $(w, id).open;
const shows = (w, id) => !$(w, id).hidden && $(w, id).offsetHeight > 0;
const actions = (w) => text(w, "profileActions");
const buttonIn = (w, el, label) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(label));
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
function profileMenu(w) {
  w.document.querySelector("#profileDialog .profileMoreTop").click();
  return [...w.document.querySelectorAll(".popMenu button")].map((b) => Object.assign(b, { words: b.textContent.trim() }));
}
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
async function profileOf(w, id) {
  ev(w, "closeProfile()");
  await w.eval("openProfile")(id); await wait(300);
}
async function choose(w, boxId, value) {
  const b = [...$(w, boxId).querySelectorAll("button")].find((x) => x.dataset.value === value);
  b.click(); await wait(300);
}
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    const sam = () => S.users.find((u) => u.id === samId);
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    await B.eval("Server.startDirectChat")(samId); await B.eval("refreshChats")();

    // ===== Settings → Your profile: status, colour, who can see it =====
    ev(A, "openProfileSettings()"); await wait(400);
    check(shows(A, "profileStatusForm") && shows(A, "profileColourChoices") && shows(A, "whoSeesChoices") && shows(A, "whoAddsChoices") && shows(A, "showOnlineSwitch"), "Settings → Your profile: status, colour, who can see it, who can add you, show when online");
    check($(A, "settingsProfile").contains($(A, "whoSeesChoices")), "…all in Your profile");
    check(/Everyone/.test($(A, "whoSeesChoices").querySelector(".on").textContent) && $(A, "showOnlineSwitch").getAttribute("aria-checked") === "true", "starts open: everyone, and online shows");
    fill(A, "profileStatusInput", "Drawing dragons"); submit(A, "profileStatusForm"); await wait(300);
    check(sam().status === "Drawing dragons" && /Drawing dragons/.test(text(A, "accountMessage")), "status saved");
    check($(A, "profileStatusInput").maxLength === 60, "…up to 60 letters");
    await choose(A, "profileColourChoices", "sky");
    check(sam().colour === "sky" && $(A, "profileColourChoices").querySelector(".on").dataset.value === "sky", "colour: Sky");
    const tiles = [...$(A, "profileBackgroundChoices").querySelectorAll(".backChoice")].map((b) => b.textContent);
    check(["Plain", "Sunrise", "Sunset", "Night sky", "Ocean", "Forest", "Candy", "Night"].every((n) => tiles.includes(n)) && $(A, "profileBackgroundChoices").querySelector(".backSample"), "Profile background: little pictures (Sunrise, Night sky…) and colours");
    await choose(A, "profileBackgroundChoices", "sunrise");
    check(sam().background === "sunrise", "background: Sunrise");
    await choose(A, "profileBackgroundChoices", "mint");
    check(sam().background === "mint" && $(A, "profileBackgroundChoices").querySelector(".on").dataset.value === "mint" && /background is Mint/.test(text(A, "accountMessage")), "background: Mint");
    ev(A, "document.getElementById('accountDialog').close()");

    // ===== Alex sees the status line in Friends and the chat =====
    await B.eval("refreshFriends")(); await wait(200);
    ev(B, "showChatTab('friends')");
    check(/@sam · Drawing dragons/.test(text(B, "friendList")), "Friends list: @sam · Drawing dragons");
    await B.eval("openChat")(ev(B, "directChatWith")(samId).id); await wait(300);
    check(/Drawing dragons/.test(B.document.querySelector("#chatHeader .chatHeaderSub").textContent), "a chat's top bar: the status line");

    // ===== Sam's profile: status, colour, online =====
    await profileOf(B, samId);
    check(text(B, "profileStatus") === "Drawing dragons" && shows(B, "profileStatus"), "the profile shows his status");
    check($(B, "profileDialog").dataset.colour === "sky" && B.getComputedStyle($(B, "profileBanner")).backgroundColor === "rgb(219, 238, 255)", "…in his colour (Sky: it fills the banner)");
    check($(B, "profileDialog").dataset.background === "mint" && B.getComputedStyle($(B, "profileDialog")).backgroundColor === "rgb(236, 250, 243)", "…and his background (Mint)");
    check(text(B, "profileSeen") === "Online now" && $(B, "profileSeen").classList.contains("online"), "a friend sees: Online now");
    // Last seen
    S.online[samId] = false; sam().last_active = new Date(Date.now() - 3 * 3600e3).toISOString();
    await profileOf(B, samId);
    check(text(B, "profileSeen") === "Seen 3 hours ago", "gone: Seen 3 hours ago");
    // Hide it
    ev(A, "openProfileSettings()"); await wait(400);
    $(A, "showOnlineSwitch").click(); await wait(300);
    check(sam().show_online === false && /won't see/.test(text(A, "accountMessage")) && $(A, "showOnlineSwitch").getAttribute("aria-checked") === "false", "Show when I'm online: off");
    await profileOf(B, samId);
    check(text(B, "profileSeen") === "", "…friends don't see online or last seen");
    $(A, "showOnlineSwitch").click(); await wait(300);
    check(sam().show_online === true, "…and on again");

    // ===== Games and badges =====
    await A.eval("recordGame")("guess", true); await A.eval("recordGame")("guess", false); await A.eval("recordGame")("speed", false);
    S.badges = [{ user: samId, badge: "first-drawing" }, { user: samId, badge: "first-win" }];
    await profileOf(B, samId);
    const games = text(B, "profileGames");
    check(shows(B, "profileGames") && /3games played/.test(games) && /1win/.test(games) && /Draw & Guessplays most/.test(games), "games: 3 played, 1 win, plays Draw & Guess most");
    const badges = [...B.document.querySelectorAll("#profileBadges .profileBadge")];
    check(badges.length === 2 && badges[0].title === "First drawing: Draw something." && badges[1].getAttribute("aria-label") === "Winner", "badges: First drawing and the new Winner");
    check(shows(B, "profileBadgesTitle"), "…under Badges");
    check(ev(B, "badgeList").some((b) => b.id === "wins-10"), "a Champion badge for 10 wins");
    check(ev(B, "tipText(tipTarget(document.querySelector('#profileBadges .profileBadge svg, #profileBadges .profileBadge .ic') || document.querySelector('#profileBadges .profileBadge')))") === "First drawing: Draw something.", "(holding a badge shows its name)");

    // ===== Best art: see it big, give it a heart =====
    const cat = "00000000-0000-4000-8000-0000000c0a71";
    const pic = (() => { const c = A.document.createElement("canvas"); c.width = 40; c.height = 30; const g = c.getContext("2d"); g.fillStyle = "#e64980"; g.fillRect(5, 5, 20, 20); return c.toDataURL("image/png"); })();
    S.drawings[cat] = { id: cat, owner: samId, title: "Dragon", thumbnail: pic, state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    await A.eval("Server.setProfileArt")(0, cat, "Dragon", pic);
    await profileOf(B, samId);
    const card = B.document.querySelector("#profileArt button.profileArtCard");
    check(card && /Dragon/.test(card.title), "a drawing on a profile can be tapped");
    card.click(); await wait(200);
    check(open(B, "artViewDialog") && text(B, "artViewTitle") === "Dragon" && text(B, "artViewBy") === "By Sam" && $(B, "artViewPicture").src.startsWith("data:image/"), "it opens big: Dragon, By Sam");
    check(Math.round($(B, "artViewDialog").getBoundingClientRect().width) === 620, "…a medium window");
    check(!$(B, "artViewLike").hidden && /Like/.test(text(B, "artViewLike")) && $(B, "artViewBack").hidden, "Like (and no arrows for just one)");
    $(B, "artViewLike").click();
    check(await until(() => (S.likes || []).length === 1), "a heart: kept on the server");
    await wait(200);
    check($(B, "artViewLike").getAttribute("aria-pressed") === "true" && /Liked/.test(text(B, "artViewLike")) && text(B, "artViewLikes") === "1 heart", "…Liked, 1 heart");
    check(/1/.test(B.document.querySelector("#profileArt .profileArtHearts").textContent), "…and on the card");
    $(B, "artViewLike").click(); await until(() => S.likes.length === 0); await wait(200);
    check(text(B, "artViewLikes") === "" && !$(B, "artViewLike").classList.contains("on"), "tap again: taken back");
    $(B, "artViewLike").click(); await until(() => S.likes.length === 1); await wait(200);
    $(B, "artViewClose").click();
    check(!open(B, "artViewDialog") && open(B, "profileDialog"), "Close: back to the profile");
    await profileOf(A, samId);
    A.document.querySelector("#profileArt button.profileArtCard").click(); await wait(200);
    check(open(A, "artViewDialog") && $(A, "artViewLike").hidden && text(A, "artViewLikes") === "1 heart" && text(A, "artViewBy") === "By you", "your own: no Like, but you see the hearts");
    ev(A, "closeProfile()"); await wait(100);
    check(!open(A, "artViewDialog"), "(closing the profile closes it too)");

    // ===== Friends you both have =====
    S.users.push({ id: "00000000-0000-4000-8000-00000000c4a2", username: "charlie", display_name: "Charlie", email: "c2@x.invalid", pw: "x", avatar: null });
    S.friendships.push({ requester: samId, addressee: "00000000-0000-4000-8000-00000000c4a2", status: "accepted" }, { requester: alexId, addressee: "00000000-0000-4000-8000-00000000c4a2", status: "accepted" });
    await profileOf(B, samId);
    check(shows(B, "profileMutual") && B.document.querySelector("#profileMutual > span:last-child").textContent === "You both know Charlie", "You both know Charlie");
    // ⋮ for a friend: Nickname, Unfriend, Report, Block (Message is a button)
    const friendItems = profileMenu(B).map((b) => b.textContent).join("|");
    check(/Nickname/.test(friendItems) && /Unfriend/.test(friendItems) && /Report/.test(friendItems) && /Block/.test(friendItems) && !/Message/.test(friendItems), "⋮ for a friend: " + friendItems);
    const box = B.document.querySelector(".popMenu");
    const r = box.getBoundingClientRect();
    check(box.matches(":popover-open") && box.contains(B.document.elementFromPoint(r.left + r.width / 2, r.top + 10)), "the menu shows in front of the profile window, and can be tapped");
    ev(B, "closeMenu()");

    // ===== Only friends =====
    await B.eval("Server.removeFriend")(samId); await B.eval("refreshFriends")();
    ev(A, "openProfileSettings()"); await wait(400);
    await choose(A, "whoSeesChoices", "friends");
    check(sam().who_sees === "friends" && /only friends can see your profile/i.test(text(A, "accountMessage")), "Who can see your profile: Only friends");
    await profileOf(B, samId);
    check(shows(B, "profilePrivate") && /private/.test(text(B, "profilePrivate")) && !shows(B, "profileBio") && !shows(B, "profileStatus") && !shows(B, "profileGames") && !shows(B, "profileArtTitle") && !B.document.querySelector("#profileArt .profileArtCard"), "not a friend: only the name and picture (This profile is private)");
    check(text(B, "profileName") === "Sam" && /Add friend/.test(actions(B)), "…they can still add him");
    // Friends of friends (Charlie is friends with both)
    await choose(A, "whoSeesChoices", "friends-of-friends");
    await profileOf(B, samId);
    check(!shows(B, "profilePrivate") && shows(B, "profileStatus") && /You both know Charlie/.test(text(B, "profileMutual")), "Friends of friends: Alex knows Charlie, so he sees it");
    // Nobody can send requests
    await choose(A, "whoAddsChoices", "nobody");
    check(sam().who_adds === "nobody", "Who can send you friend requests: Nobody");
    await profileOf(B, samId);
    const notTaking = buttonIn(B, $(B, "profileActions"), "Not taking friend requests");
    check(notTaking && notTaking.disabled && !/Add friend/.test(actions(B)), "his profile: Not taking friend requests");
    ev(B, "closeProfile()"); ev(B, "showChatTab('friends')");
    fill(B, "friendName", "sam"); submit(B, "addFriendForm"); await wait(400);
    check(/isn't taking friend requests/.test(text(B, "friendMessage")) && !S.friendships.some((f) => f.requester === alexId && f.addressee === samId), "asking by username: refused, nicely");
    await choose(A, "whoAddsChoices", "everyone"); await choose(A, "whoSeesChoices", "everyone");
    ev(A, "document.getElementById('accountDialog').close()");

    // ===== ⋮ Block and Unblock, from a profile =====
    await profileOf(B, samId);
    const strangerItems = profileMenu(B);
    check(strangerItems.map((b) => b.words).join("|") === "Report|Block", "⋮ for someone who isn't a friend: Report, Block (" + strangerItems.map((b) => b.words).join("|") + ")");
    strangerItems.find((b) => b.words === "Report").click(); await wait(200);
    check(open(B, "reportDialog") && /Report Sam/.test(text(B, "reportTitle")), "Report opens the report window");
    ev(B, "document.getElementById('reportDialog').close()");
    profileMenu(B).find((b) => b.words === "Block").click();
    check(await until(() => S.blocks.some((b) => b.blocker === alexId && b.blocked === samId)), "Block: blocked");
    check(await until(() => shows(B, "profilePrivate") && /You blocked them/.test(text(B, "profilePrivate"))), "…the profile says so (and hides the rest)");
    check(/You blocked them/.test(actions(B)), "…You blocked them");
    check(profileMenu(B).map((b) => b.words).join("|") === "Unblock|Report", "⋮ now: Unblock, Report"); ev(B, "closeMenu()");
    await profileOf(A, alexId);
    check(shows(A, "profilePrivate") && /private/.test(text(A, "profilePrivate")) && !/blocked/.test(text(A, "profilePrivate")), "Sam can't see Alex's profile either, and isn't told he was blocked");
    ev(A, "closeProfile()");
    await profileOf(B, samId);
    profileMenu(B).find((b) => b.words === "Unblock").click();
    check(await until(() => !S.blocks.length && !shows(B, "profilePrivate") && /Add friend/.test(actions(B))), "Unblock: the profile is back, with Add friend");
    ev(B, "closeProfile()");
    // Colour in dark mode: still readable
    ev(B, "changeLook('theme', 'dark')"); await wait(100);
    await profileOf(B, samId);
    check(B.getComputedStyle($(B, "profileBanner")).backgroundColor === "rgb(27, 53, 80)", "dark mode: a dark Sky");
    check(B.getComputedStyle($(B, "profileDialog")).backgroundColor === "rgb(20, 42, 34)", "…and a dark Mint background");
    // Night: dark in light mode too, with light words
    ev(B, "changeLook('theme', 'light')"); sam().background = "night";
    await profileOf(B, samId);
    check(B.getComputedStyle($(B, "profileDialog")).backgroundColor === "rgb(27, 30, 49)" && B.getComputedStyle($(B, "profileStatus")).color === "rgb(241, 240, 250)" && B.getComputedStyle($(B, "profileName")).color === "rgb(241, 240, 250)", "Night background: dark, with light words (his name too: it's under the banner now)");
    // Pictures: Night sky (stars), Sunrise…
    sam().background = "night-sky";
    await profileOf(B, samId);
    const sky = B.getComputedStyle($(B, "profileDialog")).backgroundImage;
    check(/radial-gradient/.test(sky) && /linear-gradient/.test(sky) && B.getComputedStyle($(B, "profileStatus")).color === "rgb(241, 240, 250)" && B.getComputedStyle($(B, "profileName")).color === "rgb(241, 240, 250)", "Night sky background: stars on a dark sky, light words");
    ev(B, "changeLook('theme', 'dark')"); await wait(100);
    check(/radial-gradient/.test(B.getComputedStyle($(B, "profileDialog")).backgroundImage), "…the stars stay in dark mode");
    ev(B, "changeLook('theme', 'light')"); ev(B, "closeProfile()");
    ev(B, "closeProfile()"); ev(B, "changeLook('theme', 'light')");
    // ----- Picture frames and name colours (update 22) -----
    ev(A, "openProfileSettings()"); await wait(400);
    const frames = () => [...A.document.querySelectorAll("#frameChoices button")];
    const nameButtons = () => [...A.document.querySelectorAll("#nameChoices button")];
    check(frames().length === 17 && nameButtons().length === 9, "Settings → Your profile: 17 picture frames (3 that move, 5 seasonal) and 9 name colours");
    check(frames().find((b) => b.dataset.value === "rainbow").querySelector(".framed") && frames().find((b) => b.dataset.value === "").querySelector(":not(.framed)"), "each shows your picture in that frame");
    check(frames().find((b) => b.dataset.value === "gold").disabled && /Locked: Earn 8 badges/.test(frames().find((b) => b.dataset.value === "gold").title) && nameButtons().find((b) => b.dataset.value === "galaxy").disabled, "Gold and Galaxy are rewards (locked, and it says how to get them)");
    check(nameButtons().find((b) => b.dataset.value === "ocean").querySelector(".nameGradient"), "each name colour shows your name in it");
    frames().find((b) => b.dataset.value === "rainbow").click();
    check(await until(() => sam().frame === "rainbow"), "pick Rainbow: saved");
    check(await until(() => $(A, "navAvatar").querySelector('[data-frame="rainbow"]')), "your own picture (the menu) has the frame straight away");
    nameButtons().find((b) => b.dataset.value === "ocean").click();
    check(await until(() => sam().name_style === "ocean"), "pick Ocean for your name: saved");
    $(A, "accountDialog").close();
    // Alex sees them
    ev(B, "peopleCheckedAt = 0"); await B.eval("learnPeople")([samId]); await B.eval("refreshFriends")(); await wait(200);
    // (the line with someone's picture and name, as in Friends: chat.js personLine)
    const samRow = B.eval("personLine")(samId, "Sam", "sam");
    B.document.body.appendChild(samRow);
    check(samRow && samRow.querySelector('[data-frame="rainbow"]'), "Alex sees Sam's picture in the Rainbow frame");
    const samName = samRow && samRow.querySelector(".personName");
    check(samName && samName.classList.contains("nameGradient") && samName.dataset.nameStyle === "ocean" && /gradient/.test(B.getComputedStyle(samName).backgroundImage), "…and Sam's name in Ocean colours");
    samRow.remove();
    await profileOf(B, samId);
    check($(B, "profileName").classList.contains("nameGradient") && $(B, "profileAvatar").querySelector('[data-frame="rainbow"]'), "…on Sam's profile too");
    ev(B, "closeProfile()");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
