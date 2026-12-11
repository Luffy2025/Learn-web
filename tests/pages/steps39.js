// Profiles, Call back, friend requests from Notifications, new friends' private chat, games full screen (A sam, B alex)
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
const open = (w, id) => $(w, id).open;
const actions = (w) => text(w, "profileActions");
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    // ===== A friend request in Notifications: "See requests" goes to it =====
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    await B.eval("refreshFriends")(); await wait(200);
    const item = ev(B, "noticeItems").find((i) => i.kind === "friend");
    check(item && /Sam wants to be your friend/.test(item.title), "Alex's Notifications: Sam wants to be your friend");
    check(ev(B, "currentScreen") === "home", "(Alex is on the Home page)");
    await item.actions[0][2](); await wait(300);
    check(ev(B, "currentScreen") === "chat" && $(B, "friendsView").offsetHeight > 0 && buttonIn(B, $(B, "friendList"), "Accept") && buttonIn(B, $(B, "friendList"), "Accept").offsetWidth > 0, "See requests: the Chat app opens on Friends, with Accept showing");
    // ===== Tap a name: their profile =====
    const nameLink = B.document.querySelector("#friendList .personName.profileLink");
    check(nameLink && /Sam/.test(nameLink.textContent), "names in Friends can be tapped");
    nameLink.click(); await wait(400);
    check(open(B, "profileDialog") && text(B, "profileName") === "Sam" && /@sam/.test(text(B, "profileUser")) && /Joined 1 December 2026/.test(text(B, "profileJoined")), "Sam's profile: name, @sam, when he joined");
    check(/Accept friend request/.test(actions(B)) && !/Add friend/.test(actions(B)), "…Accept (he asked), not Add friend");
    check(Math.round($(B, "profileDialog").getBoundingClientRect().width) === 620, "the profile window is medium (620) on a computer");
    buttonIn(B, $(B, "profileActions"), "Accept").click(); await wait(800);
    check(/Friends/.test(actions(B)) && /Message/.test(actions(B)) && !/Add friend/.test(actions(B)), "accepted: Friends and Message (no Add friend)");
    await A.eval("refreshChats")(); await B.eval("refreshChats")();
    check(ev(A, "directChatWith")(alexId) && ev(B, "directChatWith")(samId), "new friends get a private chat straight away");
    ev(B, "closeProfile()");
    // ===== Sam's own profile: words and best art =====
    const cat = "00000000-0000-4000-8000-0000000c0a70";
    const pic = (() => { const c = A.document.createElement("canvas"); c.width = 40; c.height = 30; const g = c.getContext("2d"); g.fillStyle = "#e64980"; g.fillRect(5, 5, 20, 20); return c.toDataURL("image/png"); })();
    S.drawings[cat] = { id: cat, owner: samId, title: "My cat", thumbnail: pic, state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    await A.eval("refreshDrawingList")();
    // In Settings: Account → Edit my profile
    ev(A, "openAccountDialog()"); await wait(100);
    check($(A, "myProfileButton").offsetWidth > 0, "Account: Edit my profile");
    $(A, "myProfileButton").click(); await wait(400);
    check(!$(A, "accountPaneSettings").hidden && $(A, "settingsProfile").offsetHeight > 0 && /Your profile/.test(text(A, "settingsProfile")), "it opens Settings → Your profile");
    check($(A, "settingsProfile").contains($(A, "displayNameInput")) && $(A, "settingsProfile").contains($(A, "accountAvatar")), "…with your picture and display name");
    fill(A, "profileBioInput", "I draw cats and play Stick Brawl"); $(A, "profileBioInput").dispatchEvent(new A.Event("input"));
    check(/32 \/ 160/.test(text(A, "profileBioCount")), "About you: a letter count (up to 160)");
    ev(A, "changeLook('chatText', 'large')"); await wait(100);
    check($(A, "profileBioInput").value === "I draw cats and play Stick Brawl", "(changing another setting doesn't lose what you're typing)");
    ev(A, "changeLook('chatText', 'normal')");
    submit(A, "profileBioForm"); await wait(300);
    check(S.users.find((u) => u.id === samId).bio === "I draw cats and play Stick Brawl" && /Saved/.test(text(A, "accountMessage")), "words saved");
    check(A.document.querySelectorAll("#settingsArt .profileArtCard.empty").length === 3, "Best art: 3 places");
    A.document.querySelector("#settingsArt .profileArtPick").click(); await wait(300);
    const choice = A.document.querySelector("#settingsArtList .profileArtChoice");
    check(choice && /My cat/.test(choice.textContent), "pick from your own drawings");
    choice.click();
    check(await until(() => S.art && S.art.length === 1, 4000), "picked: kept with his profile");
    check(S.art[0].slot === 0 && S.art[0].drawing_id === cat && S.art[0].picture.startsWith("data:image/"), "…as a small picture of the drawing");
    check(A.document.querySelectorAll("#settingsArt .profileArtCard img").length === 1 && $(A, "settingsArtList").hidden, "it shows in Settings");
    A.document.querySelector("#settingsArt .profileArtRemove").click(); await wait(300);
    check(S.art.length === 0 && A.document.querySelectorAll("#settingsArt .profileArtCard.empty").length === 3, "✕ takes it off");
    A.document.querySelector("#settingsArt .profileArtPick").click(); await wait(300);
    A.document.querySelector("#settingsArtList .profileArtChoice").click();
    await until(() => S.art.length === 1, 4000);
    // See my profile: how others see it
    $(A, "seeMyProfileButton").click(); await wait(400);
    check(open(A, "profileDialog") && /I draw cats/.test(text(A, "profileBio")) && A.document.querySelectorAll("#profileArt .profileArtCard img").length === 1 && !A.document.querySelector("#profileArt .profileArtPick"), "See my profile: the words and best art, the way others see them");
    check(/Edit profile/.test(actions(A)), "…with Edit profile");
    buttonIn(A, $(A, "profileActions"), "Edit profile").click(); await wait(300);
    check(!open(A, "profileDialog") && open(A, "accountDialog") && !$(A, "accountPaneSettings").hidden, "Edit profile: back to Settings");
    ev(A, "document.getElementById('accountDialog').close()");    // ===== Alex sees it, from the chat's top bar =====
    await B.eval("openChat")(ev(B, "directChatWith")(samId).id); await wait(300);
    const headerName = B.document.querySelector("#chatHeader .chatHeaderName.profileLink");
    check(headerName, "a chat's name at the top can be tapped");
    headerName.click(); await wait(400);
    check(open(B, "profileDialog") && /I draw cats and play Stick Brawl/.test(text(B, "profileBio")), "Alex sees Sam's words");
    check(B.document.querySelectorAll("#profileArt .profileArtCard img").length === 1 && /My cat/.test(text(B, "profileArt")) && !B.document.querySelector("#profileArt .profileArtPick"), "…and his best art (no Change buttons)");
    buttonIn(B, $(B, "profileActions"), "Message").click(); await wait(400);
    check(!open(B, "profileDialog") && ev(B, "currentScreen") === "chat" && ev(B, "openChatId") === ev(B, "directChatWith")(samId).id, "Message: their chat opens");
    // Someone who isn't a friend: Add friend
    S.users.push({ id: "00000000-0000-4000-8000-00000000c4a1", username: "charlie", display_name: "Charlie", email: "c@x.invalid", pw: "x", avatar: null });
    await B.eval("openProfile")("00000000-0000-4000-8000-00000000c4a1"); await wait(200);
    check(/Add friend/.test(actions(B)), "not friends: Add friend");
    buttonIn(B, $(B, "profileActions"), "Add friend").click(); await wait(500);
    check(S.friendships.some((f) => f.requester === alexId && f.addressee === "00000000-0000-4000-8000-00000000c4a1") && /Request sent/.test(text(B, "profileMessage")) && /Friend request sent/.test(actions(B)), "…sends a request");
    ev(B, "closeProfile()");
    // ===== Call messages: tap to call back =====
    const chatId = ev(A, "directChatWith")(alexId).id;
    await A.eval("Server").sendMessage(chatId, "📞 Missed voice call");
    await A.eval("Server").sendMessage(chatId, "🎥 Video call · 3 min");
    await A.eval("Server").sendMessage(chatId, "Hello! 📞");
    await wait(600);
    const calls = [];
    B.startCall = (c, o, v) => calls.push([c, o, v]);
    const words = [...B.document.querySelectorAll("#messageList .words")];
    const voice = words.find((w) => /Missed voice call/.test(w.textContent)), video = words.find((w) => /Video call · 3 min/.test(w.textContent)), hello = words.find((w) => /Hello/.test(w.textContent));
    check(voice && voice.classList.contains("callAgain") && video && video.classList.contains("callAgain") && hello && !hello.classList.contains("callAgain"), "call messages can be tapped (not ordinary ones)");
    check(/Call back/.test(B.getComputedStyle(voice, "::after").content), "…and say Call back");
    voice.click(); video.click();
    check(calls.length === 2 && calls[0][0] === chatId && calls[0][1] === samId && calls[0][2] === false && calls[1][2] === true, "tap: calls Sam (voice for a voice call, video for a video call)");
    voice.closest(".bubble").dataset.heldAt = Date.now(); voice.click();
    check(calls.length === 2, "(not when it was held down for the menu)");
    // ===== Games: full screen on phones and tablets =====
    await A.eval("openApp")("games"); await wait(200);
    ev(A, "openSpeedSketch()"); await wait(300);
    const full = A.document.querySelector(".gameFullButton");
    check(full && full.offsetWidth === 0, "a computer: no full screen button");
    document.getElementById("a").style.width = "800px"; await wait(300);
    check(full.offsetWidth >= 44 && full.offsetHeight >= 44, "a tablet: the full screen button (44px)");
    full.click(); await wait(200);
    check(A.document.body.classList.contains("gameFull") && !A.document.body.classList.contains("navOn") && A.document.querySelector(".gamesTop").offsetHeight === 0 && $(A, "appNav").offsetWidth === 0, "full screen: no top bar, no menu");
    check(/Exit full screen/.test(full.title) && A.document.querySelector(".padInk").getBoundingClientRect().width > 0, "…the game is still there, and the button says Exit");
    full.click(); await wait(200);
    check(!A.document.body.classList.contains("gameFull") && A.document.body.classList.contains("navOn") && A.document.querySelector(".gamesTop").offsetHeight > 0, "Exit: back to normal");
    full.click(); await wait(100);
    ev(A, "showGameMenu()"); await wait(100);
    check(!A.document.body.classList.contains("gameFull") && A.document.body.classList.contains("navOn"), "leaving the game ends full screen");
    for (const [id, game] of [["guess", "Draw & Guess"], ["pass", "Pass the Picture"], ["stick", "Stick Brawl"]]) {
      ev(A, "gameList.find(g => g.id === '" + id + "').start()"); await wait(300);
      const b = A.document.querySelector(".gameFullButton");
      check(b && b.offsetWidth >= 44, game + ": full screen button too");
      ev(A, "showGameMenu()"); await wait(100);
    }
    document.getElementById("a").style.width = "1200px";
    // ===== Leaving a game with friends asks first =====
    // (the test kit asks with the browser's box: answer it here, and note the question)
    const asked = []; let answer = false;
    A.confirm = (q) => { asked.push(q); return answer; };
    await A.eval("openApp")("games"); await wait(200);
    ev(A, "joinGuessRoom(" + JSON.stringify(chatId) + ")"); await wait(600);
    check(ev(A, "inGameWithFriends()"), "in Draw & Guess with a friend");
    // Full screen here: only the part you play with
    document.getElementById("a").style.width = "800px"; await wait(300);
    A.document.querySelector(".gameFullButton").click(); await wait(250);
    const sideCards = A.document.querySelector("#gamesBody .gameSide");
    check(sideCards.offsetHeight === 0 && A.document.querySelector("#gamesBody .gameLeft .guessControls") && $(A, "guessInput").offsetHeight > 0 && A.document.querySelector(".padInk").offsetWidth > 0 && A.document.querySelector(".gameBack").offsetWidth === 0, "full screen in Draw & Guess: the board, the guess box and Start (the cards beside it and the header go)");
    check(A.document.querySelector("#gamesBody .gameLeft").getBoundingClientRect().right <= 801, "…and it fits the screen");
    A.document.querySelector(".gameFullButton").click(); await wait(250);
    check(A.document.querySelector("#gamesBody .gameSide .guessControls") && sideCards.offsetHeight > 0, "Exit full screen: the cards and Start are back beside it");
    document.getElementById("a").style.width = "1200px"; await wait(300);
    A.document.querySelector(".gameBack").click(); await wait(250);
    check(asked.length === 1 && /Leave this game\?/.test(asked[0]), "← Games asks: Leave this game?");
    check(ev(A, "gameNow && gameNow.kind") === "guess" && ev(A, "currentScreen") === "games", "Stay: still in the game");
    answer = true;
    A.document.querySelector('#appNav [data-app="draw"]').click(); await wait(600);
    check(asked.length === 2, "the menu's Home asks too");
    check(ev(A, "currentScreen") === "home" && !ev(A, "gameNow"), "Leave: out of the game, on Home");
    await A.eval("openApp")("games"); await wait(200);
    ev(A, "openSpeedSketch()"); await wait(300);
    A.document.querySelector(".gameBack").click(); await wait(300);
    check(asked.length === 2 && A.document.querySelector("#gamesBody .gameCard"), "a game on your own (Speed Sketch): no question");
    ev(A, "startStickPractice()"); await wait(300);
    A.document.querySelector(".gameBack").click(); await wait(300);
    check(asked.length === 2, "Stick Brawl practice: no question");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
