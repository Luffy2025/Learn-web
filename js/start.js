// Starting the app (this file must load last)

// ===== Starting the app =====
// Logged in last time? Go straight to the home page. Otherwise, log in.
// (Supabase remembers who's logged in, so a refresh keeps you logged in.)
// The loading screen stays up until we know where to go, so the log-in
// screen only shows if you really need to log in
async function startApp() {
  showLoginMode("login");
  stopChat(); // shows "Log in to chat" in the bottom panel
  if (!Server.isSetUp()) {
    showScreen("login");
    showSetupMessage();
    return;
  }
  // Did you get here from a "choose a new password" email link?
  const fromResetLink = /type=recovery/.test(location.hash);
  Server.start(onAuthChange);
  try {
    const user = await Server.currentAuthUser();
    if (user && fromResetLink) {
      showScreen("login");
      showLoginMode("newPassword");
    } else if (user) {
      await afterLogIn(); // straight to your home page (or chats)
    } else {
      showScreen("login");
    }
  } catch (problem) {
    showScreen("login");
    setLoginMessage(friendlyError(problem));
  }
}

// Run fitCanvas whenever the canvas's box changes size, for any reason:
// the window, a menu opening, or a panel being dragged. (Started here, once
// every file has loaded: the browser can resize things while the files are
// still arriving, and fitCanvas needs code from layers.js)
new ResizeObserver(function () {
  fitCanvas();
}).observe(document.getElementById("canvasBox"));

// Keep an offline copy of Sunrise's files (see sw.js)
startOffline();

// Start with the Home tab open (this also sizes the canvas to fit)
toggleMenu("home");
// Start with the Brush tool picked
setTool("brush");
// The first snapshot: the empty canvas. Undo can go back to here
saveState();
// Show the log-in screen or the home page
startApp();
