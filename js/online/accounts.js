// Log in, Sign up, Forgot password and the Account window

// ===== Log in, Sign up, Forgot password =====
//   login       = username (or email, if you added one) + password
//   signup      = username + password (twice). No email needed
//   forgot      = email, to send a "choose a new password" link
//   newPassword = after clicking that link: the new password (twice)
//
// Supabase needs an email for every account. So an account without
// one gets a pretend email made from its username, like
// "sam@drawlab.invalid". ".invalid" is kept aside by the people who
// run the internet: it can never be a real website or email, so no
// email can ever be sent there, and nobody else can own it.
const pretendEmailEnd = "@drawlab.invalid";
function pretendEmail(username) {
  return username.toLowerCase() + pretendEmailEnd;
}
function isRealEmail(email) {
  return Boolean(email) && !email.endsWith(pretendEmailEnd);
}
function looksLikeEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}
let loginMode = "login";
function showLoginMode(mode) {
  loginMode = mode;
  // how = how it shows ("flex" for a row of things, or "" for normal)
  function show(id, yes, how) {
    document.getElementById(id).style.display = yes ? how || "" : "none";
  }
  show("loginTabs", mode === "login" || mode === "signup", "flex");
  show("loginNameLabel", mode === "login" || mode === "signup");
  show("loginEmailLabel", mode === "forgot");
  document.getElementById("loginNameText").textContent =
    mode === "signup"
      ? "Username (friends find you by this)"
      : "Username or email";
  show("loginPasswordLabel", mode !== "forgot");
  show(
    "loginConfirmLabel",
    mode === "signup" || mode === "newPassword",
  );
  show("forgotLink", mode === "login");
  show("backToLoginLink", mode === "forgot");
  document.getElementById("loginTab").style.fontWeight =
    mode === "login" ? "bold" : "normal";
  document.getElementById("signupTab").style.fontWeight =
    mode === "signup" ? "bold" : "normal";
  document.getElementById("loginPasswordText").textContent =
    mode === "login" ? "Password" : "Password (at least 8 characters)";
  document.getElementById("loginPassword").autocomplete =
    mode === "login" ? "current-password" : "new-password";
  document.getElementById("loginSubmit").textContent = {
    login: "Log in",
    signup: "Create account",
    forgot: "Email me a link",
    newPassword: "Save new password",
  }[mode];
  document.getElementById("loginIntro").textContent = {
    login: "Draw and chat with your friends.",
    signup: "Draw and chat with your friends.",
    forgot:
      "Type the email you added to your account. We'll send it a link to choose a new password. (Only works if you added an email in Account settings.)",
    newPassword: "Choose a new password for your account.",
  }[mode];
  setLoginMessage("");
}

// Red = something's wrong, green = good news or what to do next
function setLoginMessage(text, good) {
  const message = document.getElementById("loginError");
  message.textContent = text;
  message.style.color = good ? "#1a7f37" : "#cc0000";
}

function showSetupMessage() {
  setLoginMessage(
    window.supabase === undefined
      ? "Couldn't load the online part of Sunrise. Check your internet, then refresh the page."
      : "Sunrise's online accounts aren't set up yet. Follow docs/SETUP-ONLINE.md to connect it to Supabase.",
  );
}

// The big button on the log-in screen was pressed (or Enter)
document
  .getElementById("loginForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault(); // don't reload the page (what forms normally do)
    if (!Server.isSetUp()) {
      showSetupMessage();
      return;
    }
    const name = document.getElementById("loginName").value.trim();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const confirm = document.getElementById("loginConfirm").value;
    const mode = loginMode;

    // Check what was typed before asking the server
    let problem = "";
    if (mode === "forgot" && !looksLikeEmail(email))
      problem = "Type your email address, like sam@example.com.";
    if (mode === "login" && name === "")
      problem = "Type your username (or your email, if you added one).";
    if (mode === "login" && password === "")
      problem = problem || "Type your password.";
    if (mode === "signup" && !/^[A-Za-z0-9_-]{3,20}$/.test(name))
      problem =
        "Usernames are 3 to 20 letters, numbers, - or _ (no spaces).";
    if (mode === "signup" || mode === "newPassword") {
      if (password.length < 8)
        problem = problem || "Passwords need at least 8 characters.";
      else if (password !== confirm)
        problem = problem || "The two passwords don't match.";
    }
    if (problem) {
      setLoginMessage(problem);
      return;
    }

    const button = document.getElementById("loginSubmit");
    button.disabled = true; // so pressing twice doesn't do it twice
    setLoginMessage("Please wait…", true);
    try {
      if (mode === "login") {
        // Has an @? It's an email. Otherwise it's a username
        await Server.logIn(
          name.includes("@") ? name : pretendEmail(name),
          password,
        );
        await afterLogIn();
      } else if (mode === "signup") {
        if (!(await Server.usernameAvailable(name))) {
          setLoginMessage("That username is taken. Pick another.");
          return;
        }
        if (await Server.signUp(pretendEmail(name), password, name)) {
          await afterLogIn();
        } else {
          // Supabase is waiting for an email that can never arrive
          setLoginMessage(
            "Supabase's \"Confirm email\" setting needs to be turned off for accounts without an email. See docs/SETUP-ONLINE.md, step 4.",
          );
        }
      } else if (mode === "forgot") {
        await Server.sendPasswordReset(email);
        setLoginMessage(
          "If there's an account with that email, we've sent it a link. Check your inbox (and junk mail).",
          true,
        );
      } else {
        await Server.changePassword(password);
        history.replaceState(null, "", pageAddress()); // tidy the address bar
        await afterLogIn();
      }
    } catch (problem) {
      setLoginMessage(friendlyError(problem));
    } finally {
      button.disabled = false;
      document.getElementById("loginPassword").value = "";
      document.getElementById("loginConfirm").value = "";
    }
  });

// Supabase tells us when you log in or out (on its own too, like when
// you click a "new password" link, or log out in another tab)
function onAuthChange(event) {
  if (event === "PASSWORD_RECOVERY") {
    showScreen("login");
    showLoginMode("newPassword");
  } else if (event === "SIGNED_OUT" && currentUser !== null) {
    stopLive();
    stopChat();
    currentUser = null;
    currentDrawing = null;
    showScreen("login");
    showLoginMode("login");
    setLoginMessage("You've been logged out.");
  }
}

// Logged in: get your profile, start the chat, show the home page
async function afterLogIn() {
  const profile = await Server.myProfile();
  if (!profile) throw new Error("Couldn't find your account.");
  currentUser = profile;
  people[profile.id] = {
    id: profile.id,
    username: profile.username,
    display_name: profile.displayName,
    avatar: profile.avatar,
  };
  setLoginMessage("");
  startChat();
  refreshNotifications().then(notificationsByDefault); // (on unless you turned them off: notify.js)
  checkBadges(false); // your streak and badges (fun.js)
  setTimeout(uploadDrafts, 1500); // drawings kept on this device while offline (offline.js)
  checkSafety(); // blocked from messaging? safety alerts for the admin? (safety.js)
  setTimeout(sendWaitingMessages, 2000); // messages that were waiting for the internet (chatextras.js)
  loadContests(); // contests with friends, for the Home page (contests.js)
  learnPeople([currentUser.id]).then(function () {
    showMyAvatar(); // (your own picture frame: looks.js)
    accountLookReady.then(syncSeasonFrame); // (a seasonal theme's frame: seasontheme.js)
  });
  loadCloseFriends(); // (profilemore.js)
  loadStickers(); // your stickers (stickers.js)
  loadFamily(); // Family view (family.js)
  loadPresence(); // your status: Online, Busy, Do not disturb (presence.js)
  setTimeout(handleAddLink, 1200); // opened from a friend's QR code? (qradd.js)
  loadComics(); // comics with friends (comics.js)
  loadRequests(); // drawing requests (requests.js)
  loadAccountLook(); // your colours and settings, from your account (settings.js)
  refreshInbox(); // drawings shared with you (Notifications)
  refreshNotices(); // calls and invites of the last 3 days (notices.js)
  if (chatToOpen) appMode = "chat"; // (tapped a notification)
  const worldLinkGood = typeof worldLinkToOpen !== "undefined" && worldLinkToOpen && !worldLinkToOpen.problem; // (worldlink.js)
  if (worldLinkGood) {
    // (a development link into World: straight there, no Home page first (nor its tour))
  } else if (appMode === "chat") showChatApp();
  else if (appMode === "draw") await showHome("home");
  else if (appMode === "dashboard") await showHome("dashboard");
  else if (appMode === "games") showGamesApp();
  else showApps();
  if (chatToOpen && appMode === "chat") openChatFromNotification(chatToOpen);
  chatToOpen = null; // (only once)
  if (typeof worldLinkToOpen !== "undefined" && worldLinkToOpen) openWorldLink(worldLinkToOpen); // (a development link into World: worldlink.js)
  if (callFromAlert) pickUpCallFromAlert(callFromAlert.id, callFromAlert.answer); // (tapped a call notification: calls.js)
  else checkForRingingCall(); // (a friend calling right now? calls.js)
  callFromAlert = null;
}

// The apps page isn't used any more: the menu (Home, Chat, Games, Dashboard, Me) is
// on every page. Anything that still asks for it gets the Home page
function showApps() {
  if (currentUser === null) return;
  openApp("draw");
}

// The menu (hello.html #appNav, css/nav.css): only on the Home page, the
// Chat app and the Games app, with the one you're on lit up.
// showScreen calls this every time the screen changes
function showNavFor(screen) {
  const app = { home: homeView === "dashboard" ? "dashboard" : "draw", chat: "chat", games: "games" }[screen]; // (the Home page or the Dashboard: screens.js)
  document.body.classList.toggle("navOn", Boolean(app) && currentUser !== null);
  // The drawing stays underneath the other pages. Its tool dock and menus
  // (css/editor.css) only show while it's the page you're on
  document.body.classList.toggle("inEditor", screen === "editor");
  if (screen !== "editor" && typeof toggleEditorMore === "function") {
    toggleEditorMore(false);
    toggleToolSheet(false);
    toggleEditorChat(false);
    toggleSidePanel(false);
  }
  for (const button of document.querySelectorAll("#appNav [data-app]")) {
    const here = button.dataset.app === app;
    button.classList.toggle("on", here);
    if (here) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  const name = document.getElementById("navUserName");
  if (name && currentUser) name.textContent = currentUser.displayName;
}
// Open an app from the apps page
async function openApp(mode) {
  setAppMode(mode);
  if (mode === "chat") showChatApp();
  else if (mode === "games") showGamesApp();
  else if (mode === "dashboard") await showHome("dashboard");
  else await showHome("home");
}

// The Chat app's screen
function showChatApp() {
  setAppMode("chat");
  document.getElementById("chatAppUserName").textContent = currentUser.displayName;
  showMyAvatar();
  showScreen("chat");
}

async function logOut() {
  await saveNow();
  await Server.iAmOffline().catch(function () {}); // grey dot for friends straight away
  stopLive();
  stopChat();
  await notificationsLogOut(); // (no alerts for this account here any more)
  funStats = null;
  safetyAdmin = false; // (safety.js)
  myBlock = null;
  showBlockedNote();
  closeSafetyPopup();
  showSafetyButton(0);
  currentUser = null; // first, so onAuthChange doesn't say "You've been logged out"
  currentDrawing = null;
  try {
    await Server.logOut();
  } catch (problem) {
    // Offline? You're still logged out on this device
  }
  setAppMode("apps"); // after logging in again: the apps page
  showScreen("login");
  showLoginMode("login");
}

// ===== ⚙ Account =====
function openAccountDialog() {
  showMyName();
  document.getElementById("displayNameInput").value = currentUser.displayName;
  showEmailNow();
  showDrawingSpace(); // (files.js)
  document.getElementById("newEmail").value = "";
  document.getElementById("accountMessage").textContent = "";
  document.getElementById("newPassword").value = "";
  document.getElementById("newPasswordConfirm").value = "";
  document.getElementById("deleteAccountName").value = "";
  showMyAvatar();
  showNotifyState();
  showAccountTab("Account"); // (settings.js)
  document.getElementById("accountDialog").showModal();
}

// ----- Display name -----
// What everyone sees (1 to 30 letters). Your username never changes, so
// friends can still find you
function showMyName() {
  for (const id of ["chatAppUserName", "gamesAppUserName", "homeUserName", "navUserName"]) {
    const spot = document.getElementById(id);
    if (spot) spot.textContent = currentUser.displayName;
  }
  document.getElementById("accountWho").textContent = currentUser.displayName + " (username: " + currentUser.username + ")";
  document.getElementById("nameAbout").textContent = "What everyone sees. Your username (" + currentUser.username + ") stays the same, so friends can still find you.";
}
document.getElementById("nameForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  const box = document.getElementById("displayNameInput");
  const message = document.getElementById("accountMessage");
  const name = box.value.replace(/\s+/g, " ").trim();
  if (!name) {
    message.textContent = "Type a name first.";
    return;
  }
  if (name.length > 30) {
    message.textContent = "A name can be up to 30 letters.";
    return;
  }
  if (name === currentUser.displayName) {
    message.textContent = "That's your name already.";
    return;
  }
  const button = document.getElementById("displayNameButton");
  button.disabled = true;
  try {
    await Server.setDisplayName(name);
    currentUser.displayName = name;
    if (people[currentUser.id]) people[currentUser.id].display_name = name;
    box.value = name;
    showMyName();
    soon(refreshChats); // (your name in your chats)
    message.textContent = "Saved. Everyone now sees you as " + name + ".";
  } catch (problem) {
    message.textContent = friendlyError(problem);
  } finally {
    button.disabled = false;
  }
});

// ----- Profile picture -----
function showMyAvatar() {
  for (const [id, size] of [
    ["accountAvatar", 56],
    ["homeAvatar", 28],
    ["chatAppAvatar", 28],
    ["gamesAppAvatar", 28],
    ["navAvatar", 28],
  ]) {
    const spot = document.getElementById(id);
    spot.innerHTML = "";
    spot.appendChild(avatarElement(currentUser.id, size));
  }
  document.getElementById("removeAvatarButton").style.display =
    currentUser.avatar ? "" : "none";
}

// You picked a picture: cut a square from its middle, shrink it to
// 128 x 128 (small, so it loads fast everywhere), and save it
document
  .getElementById("avatarInput")
  .addEventListener("change", function () {
    const file = this.files[0];
    this.value = "";
    if (!file) return;
    const address = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(address);
      const side = Math.min(img.width, img.height);
      const square = document.createElement("canvas");
      square.width = 128;
      square.height = 128;
      square
        .getContext("2d")
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          128,
          128,
        );
      setAvatar(square.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = function () {
      URL.revokeObjectURL(address);
      setAccountMessage("Sorry, that picture can't be opened. Try a JPG or PNG.");
    };
    img.src = address;
  });

// Save a new profile picture (null = remove it)
async function setAvatar(avatar) {
  try {
    await Server.setAvatar(avatar);
  } catch (problem) {
    setAccountMessage(friendlyError(problem));
    return;
  }
  currentUser.avatar = avatar;
  people[currentUser.id].avatar = avatar;
  showMyAvatar();
  setAccountMessage(avatar ? "Profile picture saved." : "Profile picture removed.", true);
}
// Say whether you've added an email
function showEmailNow() {
  const real = isRealEmail(currentUser.email);
  document.getElementById("emailNow").textContent = real
    ? "Your email: " +
      currentUser.email +
      ". Log in with it, and use it if you forget your password."
    : "No email yet. Add one so you can get a new password if you forget yours. (Nobody else can see it.)";
  document.getElementById("emailButton").textContent = real
    ? "Change email"
    : "Add email";
}

document
  .getElementById("emailForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const email = document.getElementById("newEmail").value.trim().toLowerCase();
    if (!looksLikeEmail(email) || !isRealEmail(email)) {
      setAccountMessage("Type your email address, like sam@example.com.");
      return;
    }
    let changed;
    try {
      changed = await Server.changeEmail(email);
    } catch (problem) {
      setAccountMessage(friendlyError(problem));
      return;
    }
    document.getElementById("newEmail").value = "";
    if (changed) {
      currentUser.email = email;
      showEmailNow();
      setAccountMessage(
        "Email saved! From now on, log in with " + email + " (not your username).",
        true,
      );
    } else {
      setAccountMessage(
        "Nearly done! Click the link in the email we sent to " + email + ".",
        true,
      );
    }
  });

function setAccountMessage(text, good) {
  const message = document.getElementById("accountMessage");
  message.textContent = text;
  message.style.color = good ? "#1a7f37" : "#cc0000";
}

document
  .getElementById("passwordForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const password = document.getElementById("newPassword").value;
    if (password.length < 8) {
      setAccountMessage("Passwords need at least 8 characters.");
      return;
    }
    if (password !== document.getElementById("newPasswordConfirm").value) {
      setAccountMessage("The two passwords don't match.");
      return;
    }
    try {
      await Server.changePassword(password);
      document.getElementById("newPassword").value = "";
      document.getElementById("newPasswordConfirm").value = "";
      setAccountMessage("Password changed.", true);
    } catch (problem) {
      setAccountMessage(friendlyError(problem));
    }
  });

document
  .getElementById("deleteAccountForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const typed = document
      .getElementById("deleteAccountName")
      .value.trim()
      .toLowerCase();
    if (typed !== currentUser.username) {
      setAccountMessage(
        'Type your username ("' + currentUser.username + '") to delete your account.',
      );
      return;
    }
    try {
      // Your drawings' files first (after this, nobody is allowed to)
      for (const id of await Server.myOwnDrawingIds().catch(() => [])) await deleteDrawingFiles(id);
      await Server.deleteAccount();
    } catch (problem) {
      setAccountMessage(friendlyError(problem));
      return;
    }
    stopLive();
    stopChat();
    currentUser = null;
    currentDrawing = null;
    document.getElementById("accountDialog").close();
    showScreen("login");
    showLoginMode("login");
    setLoginMessage("Your account and everything in it was deleted.", true);
  });
