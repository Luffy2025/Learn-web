// The welcome tour, lessons, the Help centre, and "What's new"
//
// Tours: the first time you open each part of Sunrise (the apps page, the
// Draw home page, a drawing, Chat, Games) a few bubbles point at the main
// things. Some steps are "Try it" steps: the bubble waits for you to do
// the thing (draw a line, pick a colour...) and then says "Nice!". Each
// account sees each tour once on each device.
// Help centre: every lesson, to play again any time, and answers to
// "How do I…?" (the Help buttons, and Account → Help).
//
// What's new: after an update, a small window lists what's new (once).
// People who are brand new get the tour instead.

// ===== The tours =====
// A step: target (what to point at), title, words. Optional:
//   around: "parent"  point at the thing's box instead
//   tryIt: { words, on: [event, selector] }  wait until you do it
//   media: "(max-width: 1023px)"  only on screens this size (a step with
//     another one standing in for it on other sizes; Help counts only these)
const tours = {
  apps: [
    { title: "Welcome to Sunrise!", words: "A quick look around (about a minute). Press Skip any time: you can play it again from Help." },
    // (the menu: at the bottom on phones, on the left on bigger screens)
    { target: '#appNav [data-app="draw"]', title: "Home", words: "Your drawings. Make new ones, start from a template, add photos and stickers, and draw together with friends." },
    { target: '#appNav [data-app="chat"]', title: "Chat", words: "Message your friends and groups. Send photos and voice messages, and call each other. A red number here means new messages." },
    { target: '#appNav [data-app="games"]', title: "Games", words: "Drawing games and Stick Brawl: play with friends, or on your own." },
    { target: "#appNav .navMe", title: "Me", words: "Your account: your picture, notifications (so messages and calls reach you when Sunrise is closed), drawing space, badges, settings and Log out." },
    // (Help: in the menu on bigger screens, at the top on phones. Only the one you can see is shown)
    { media: "(min-width: 600px)", target: "#appNav .navHelp", title: "Help is always here", words: "Lessons for drawing, chat, calls and games, and answers to \"How do I…?\". Each part of Sunrise also shows you around the first time you open it." },
    { media: "(max-width: 599px)", target: "#homePage .helpButton", title: "Help is always here", words: "Lessons for drawing, chat, calls and games, and answers to \"How do I…?\". Each part of Sunrise also shows you around the first time you open it." },
  ],
  home: [
    { target: "#templateList", around: "parent", title: "Start something new", words: "Each card starts a new drawing: a blank page, or a template to colour in or finish." },
    { target: "#drawingList", around: "parent", title: "My drawings", words: "Everything you draw is saved here by itself. Search them, put them in folders, and open the ⋯ menu on a card to rename, copy or delete." },
    { target: "#funBar", title: "Challenges and badges", words: "Today's challenge, the weekly challenge (post a drawing and vote), your drawing streak and your badges." },
    { target: "#templateList", around: "parent", title: "Your turn", words: "", tryIt: { words: "Pick any card to start a drawing. (Then the drawing lesson starts.)", on: ["click", "#templateList"] } },
  ],
  editor: [
    { title: "Drawing lesson", words: "Let's try the main things, one at a time. You can't break anything: Undo fixes every mistake." },
    { target: "#brushTool", title: "The brush", words: "The brush is picked already.", tryIt: { words: "Draw a line on the page.", on: ["pointerup", "#stage"] } },
    { media: "(min-width: 600px)", target: "#brushColour", title: "Colours", words: "", tryIt: { words: "Pick a new colour, then draw again.", on: ["input", "#brushColour"] } },
    { media: "(min-width: 600px)", target: "#brushSize", title: "Thick or thin", words: "", tryIt: { words: "Slide this to change how thick the brush is.", on: ["input", "#brushSize"] } },
    // (phones and tablets: colour, size and opacity are behind the colour button in the tool dock, css/editor.css)
    { media: "(max-width: 599px)", target: "#dockColour", title: "Colours and sizes", words: "Your colour. Tap it to change the colour, how thick the brush is, and how see-through.", tryIt: { words: "Tap it and pick a new colour.", on: ["input", "#brushColour"] } },
    { target: "#undoButton", title: "Undo", words: "Made a mistake? Undo takes back the last thing (Redo puts it back). Keys: Ctrl+Z and Ctrl+Y.", tryIt: { words: "Press Undo.", on: ["click", "#undoButton"] } },
    { target: "#eraserTool", around: "parent", title: "More tools", words: "Eraser, Select (cut and move part of a drawing), Fill, Smudge, Blur, the colour picker and more. Point at a tool to see its name and its key." },
    { media: "(min-width: 600px)", target: "#insertButton", title: "Insert", words: "Photos, stickers, shapes and text go on top of your drawing, and you can move them any time.", tryIt: { words: "Open Insert to see what's there.", on: ["click", "#insertButton"] } },
    { media: "(max-width: 599px)", target: "#dockInsert", title: "Insert", words: "Photos, stickers, shapes and text go on top of your drawing, and you can move them any time.", tryIt: { words: "Tap + to see what's there.", on: ["click", "#dockInsert"] } },
    { target: "#cursorTool", title: "Move, resize, turn", words: "With the Cursor, tap something you inserted: drag it to move it, drag a round corner to resize it, and the top handle to turn it. Drag it right off the page to delete it." },
    { media: "(min-width: 1024px)", target: "#layerList", around: "parent", title: "Layers", words: "Like see-through sheets on top of each other. Drag rows to put things in front or behind; the ⋯ on a layer changes how see-through it is." },
    { media: "(max-width: 1023px)", target: "#panelButton", title: "Layers", words: "Like see-through sheets on top of each other. This button opens them (and the settings of the thing you picked)." },
    { media: "(min-width: 600px)", target: "#toolsButton", title: "Tools", words: "Special brushes, the ruler, guides, a reference picture to copy from, and animation." },
    { media: "(max-width: 599px)", target: "#dockTools", title: "Tools", words: "Special brushes, the ruler, guides, a reference picture to copy from, and animation." },
    { media: "(min-width: 1024px)", target: "#shareDrawingButton", title: "Draw together", words: "Share a drawing with friends: you can all draw on it at the same time and see each other's pointers." },
    { media: "(min-width: 1024px)", target: "#savePictureButton", title: "Save a picture", words: "Save your drawing as a picture (PNG, JPG, PDF or SVG) to keep or send. Your drawing itself is saved in Sunrise by itself." },
    { media: "(min-width: 1024px)", target: "#sideTabChat", title: "Chat while you draw", words: "Your chats are in this tab, next to Layers. A red number means new messages." },
    { media: "(max-width: 1023px)", target: "#editorMoreButton", title: "More", words: "Share the drawing with friends (you can all draw on it at once), save it as a picture, chat while you draw, or clear it." },
    { target: "#homePageButton", title: "That's it!", words: "The Home page button takes you back to all your drawings. Press ? any time to see every keyboard shortcut." },
  ],
  chat: [
    { target: "#chatsTab", title: "Your chats", words: "All your chats, newest first. A number means messages you haven't read." },
    { target: "#friendsTab", title: "Friends", words: "Add friends by their username, and answer friend requests. You can only call friends.", tryIt: { words: "Open Friends.", on: ["click", "#friendsTab"] } },
    { target: "#addFriendForm", title: "Add a friend", words: "Type a friend's username here and press Add. They get a request to say yes to." },
    { target: "#groupsTab", title: "Groups", words: "Make a group to chat with several friends at once (the + button)." },
    { target: "#messageInput", around: "parent", title: "Messages", words: "Open a chat, then type here. Next to it: emoji, photos and videos, and hold the microphone for a voice message." },
    { target: "#chatHeader", title: "Calls", words: "In a chat with a friend, the phone and camera buttons up here start a voice or video call. Turn on notifications (Account) so calls ring even when Sunrise is closed." },
    { title: "More in each message", words: "Press and hold a message (with a finger or the mouse) to react, reply, edit, delete or report it. \"Select messages\" deletes several at once." },
  ],
  games: [
    { target: ".gameCards", title: "Pick a game", words: "Some you play on your own (Speed Sketch, Trace It, Memory Draw, Finish the Drawing), some with friends from one of your chats." },
    { target: "#game-guess", title: "Draw & Guess", words: "Take turns: one draws, everyone else has 3 guesses. Harder words are worth more points. Up to 5 rounds, then the winner is shown." },
    { target: "#game-stick", title: "Stick Brawl", words: "Stick people fight on floating islands. Knock your friends off the edge! Practise against Sunrise first." },
    { title: "Playing with friends", words: "Pick a chat, then press \"Invite the chat\": your friends get a Join button (and a pop-up in 1-to-1 chats) that takes them straight into the game." },
  ],
};
// The lessons in the Help centre (the same tours, with a name each)
const lessons = [
  { tour: "apps", icon: "map", name: "Welcome to Sunrise", about: "The apps, your account, and where help is.", screen: "apps" },
  { tour: "home", icon: "palette", name: "Your drawings", about: "Templates, your saved drawings, challenges and badges.", screen: "home" },
  { tour: "editor", icon: "pencil", name: "Drawing lesson", about: "Try the brush, colours, Undo, Insert, layers and more, step by step.", screen: "editor" },
  { tour: "chat", icon: "messages-square", name: "Chat and calls", about: "Friends, groups, messages, voice messages and calls.", screen: "chat" },
  { tour: "games", icon: "gamepad-2", name: "Games", about: "The games, and how to play with friends.", screen: "games" },
];
// "How do I…?" in the Help centre
const helpAnswers = [
  ["Undo a mistake", "Press Undo (the curved arrow at the top), or Ctrl+Z. Redo is Ctrl+Y."],
  ["Move, resize or delete something I added", "Pick the Cursor tool and tap it. Drag to move, drag a round corner to resize, the top handle turns it. Delete: the Delete button, or drag it right off the page."],
  ["Delete several things at once", "With the Cursor, press \"Pick several\", tap each thing, then Delete. In a chat: ⋯ → Select messages."],
  ["Draw with a friend", "Open the drawing, press Share and pick your friend. They get a message (and a notification) to accept: then it opens for them and you draw together live."],
  ["Stop someone's calls ringing", "In your chat with them, open ⋮ → Mute calls (or press the bell button on their call). Their calls don't ring for you on any device; they show in Notifications as missed. ⋮ → Unmute calls undoes it."],
  ["See someone's profile", "Tap their name or picture: in Friends, at the top of your chat with them, or on their messages in a group. You see a few words about them, when they joined, their best art, and Add friend or Message."],
  ["Change my profile", "Me (Account) → Settings → Your profile: your picture, display name, a few words about you, and up to 3 of your drawings as your best art. \"See my profile\" shows it the way others see it."],
  ["See missed calls and invites", "Press the bell next to your picture. Missed calls, game invites, drawings shared with you and friend requests stay there for 3 days."],
  ["Get messages and calls when Sunrise is closed", "Account → Notifications → Turn on. On iPhone or iPad, first add Sunrise to your Home Screen (Share → Add to Home Screen) and open it from there."],
  ["Move or hide the call window", "Drag the bar at its top to move it, drag its bottom-right corner to resize it, and press the small button at the top right to shrink it to one line."],
  ["Play a game with friends", "Games → pick a game → pick a chat → Invite the chat. Everyone who joins the same chat plays together."],
  ["Save my drawing as a picture", "In the drawing, press Save picture (the download button) and pick PNG, JPG, PDF or SVG."],
  ["Share Sunrise with a friend", "Open Me in the menu, then Share Sunrise: they can scan the QR code with their phone camera."],
  ["Change Sunrise's colours or text size", "Account → Settings: light or dark, the main colour, your messages' colour, the chat's text size and background, and more."],
];
let tourNow = null; // { name, steps, at, box, bubble, stopTry }
let tourAfterOpen = null; // a lesson waiting for its screen (like "open a drawing first")

function tourKey(name) {
  return "sunrise-tour-" + name + "-" + (currentUser ? currentUser.id : "nobody");
}
// Each tour shows by itself once on your account: seen on this device, or
// on any other (kept with your settings: settings.js). "Show me around"
// (Help) shows one again any time
function tourSeen(name) {
  if (typeof accountToursSeen === "function" && accountToursSeen().includes(name)) return true;
  try {
    return localStorage.getItem(tourKey(name)) === "done";
  } catch (problem) {
    return true; // (no storage: don't keep showing it)
  }
}
function markTourSeen(name) {
  try {
    localStorage.setItem(tourKey(name), "done");
  } catch (problem) {
    // (fine)
  }
  if (typeof addAccountTourSeen === "function") addAccountTourSeen(name);
}
// The tours seen on this device by whoever is logged in (before they were
// kept with your account: settings.js adds them to it)
function toursSeenOnDevice() {
  return Object.keys(tours).filter(function (name) {
    try {
      return localStorage.getItem(tourKey(name)) === "done";
    } catch (problem) {
      return false;
    }
  });
}
// showScreen calls this: a tour the first time you see a screen
function maybeShowTour(screen) {
  if (window.sunriseNoTour || !currentUser) return;
  const wanted = tourAfterOpen === screen;
  if (wanted) tourAfterOpen = null;
  // New here? The welcome tour (the menu: Home, Chat, Games, Me) comes
  // first, on whichever of those pages you land. That page's own tour
  // comes the next time you open it
  // (the welcome tour keeps going while you move between them: it counts as
  // seen as soon as it starts, so check for it first)
  if (tourNow && tourNow.name === "apps" && ["home", "chat", "games"].includes(screen) && !wanted) return;
  let name = screen;
  if (["home", "chat", "games"].includes(screen) && !wanted && !tourSeen("apps")) name = "apps";
  if (tourNow) {
    if (tourNow.name === name) return; // (the welcome tour keeps going as you use the menu)
    // Left that part of Sunrise: its tour stops. (The last step of a tour
    // can lead to the next one, like "Open Draw": then it counts as done)
    endTour(Boolean(tourNow.leading));
  }
  if (!tours[name] || (tourSeen(name) && !wanted)) {
    if (screen === "home") maybeShowNews();
    return;
  }
  // (a moment later, so the screen has finished drawing; and once your
  // account has said which tours you've seen, on another device maybe)
  setTimeout(async function () {
    if (typeof accountLookReady !== "undefined") await Promise.race([accountLookReady, new Promise((r) => setTimeout(r, 4000))]);
    if (!wanted && tourSeen(name)) return;
    if (currentScreen === screen && !tourNow && !document.querySelector("dialog[open]")) startTour(name);
  }, 400);
}
function startTour(name) {
  endTour(false);
  markNewsSeen(); // (the tour shows everything: no "What's new" as well)
  const steps = tours[name].filter(function (step) {
    return !step.target || visibleTarget(step);
  });
  if (steps.length === 0) return;
  // Seen as soon as it starts (leaving half way through doesn't bring it
  // back: Help → "Show me around" shows it again)
  markTourSeen(name);
  const box = document.createElement("div");
  box.id = "tourSpot";
  const bubble = document.createElement("div");
  bubble.id = "tourBubble";
  bubble.setAttribute("role", "dialog");
  bubble.setAttribute("aria-live", "polite");
  document.body.append(box, bubble);
  tourNow = { name, steps, at: 0, box, bubble, stopTry: null };
  showTourStep();
}
function visibleTarget(step) {
  let el = document.querySelector(step.target);
  if (el && step.around === "parent") el = el.parentElement;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  // (it must be on the screen: not hidden, or slid away like the phone side panel.
  // A button scrolled out of sight in the phone's tool dock counts: the step
  // scrolls it into view)
  const inDock = el.closest && el.closest("#toolRow");
  const onScreen = r.width > 0 && r.height > 0 && (inDock || (r.right > 0 && r.left < window.innerWidth)) && getComputedStyle(el).visibility !== "hidden";
  return onScreen ? el : null;
}
function goToTourStep(n) {
  const t = tourNow;
  if (!t) return;
  if (t.stopTry) t.stopTry();
  t.stopTry = null;
  t.at = n;
  showTourStep();
}
function showTourStep() {
  const t = tourNow;
  if (!t) return;
  const step = t.steps[t.at];
  const el = step.target ? visibleTarget(step) : null;
  // The spotlight: a hole round the thing (the rest of the page goes dim)
  if (el) {
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = el.getBoundingClientRect();
    const pad = 6;
    Object.assign(t.box.style, {
      display: "",
      left: r.left - pad + "px",
      top: r.top - pad + "px",
      width: r.width + pad * 2 + "px",
      height: r.height + pad * 2 + "px",
    });
  } else Object.assign(t.box.style, { display: "", left: "50%", top: "40%", width: "0px", height: "0px" });
  t.box.classList.toggle("tryIt", Boolean(step.tryIt));
  // The bubble: words and buttons
  const b = t.bubble;
  b.textContent = "";
  const count = document.createElement("small");
  count.textContent = t.at + 1 + " of " + t.steps.length;
  const progress = document.createElement("div");
  progress.className = "tourProgress";
  const bar = document.createElement("span");
  bar.style.width = Math.round(((t.at + 1) / t.steps.length) * 100) + "%";
  progress.appendChild(bar);
  const title = document.createElement("b");
  title.textContent = step.title;
  const words = document.createElement("p");
  words.textContent = step.words;
  if (!step.words) words.style.display = "none";
  b.append(count, progress, title, words);
  const last = t.at === t.steps.length - 1;
  // A "Try it" step: wait for you to do it
  let tryLine = null;
  if (step.tryIt) {
    tryLine = document.createElement("div");
    tryLine.className = "tourTry";
    setIconLabel(tryLine, "pointer", "Try it: " + step.tryIt.words);
    b.appendChild(tryLine);
  }
  const buttons = document.createElement("div");
  buttons.className = "tourButtons";
  const skip = document.createElement("button");
  skip.textContent = "End tour";
  skip.className = "tourSkip";
  skip.addEventListener("click", () => endTour(true));
  buttons.appendChild(skip);
  if (t.at > 0) {
    const back = document.createElement("button");
    setIconLabel(back, "chevron-left", "Back");
    back.addEventListener("click", () => goToTourStep(t.at - 1));
    buttons.appendChild(back);
  }
  const next = document.createElement("button");
  next.className = "tourNext";
  const nextWords = function (done) {
    next.textContent = "";
    if (last) setIconLabel(next, "check", step.tryIt && !done ? "Skip" : "Got it");
    else if (step.tryIt && !done) next.textContent = "Skip this";
    else next.append(document.createTextNode("Next "), iconElement("chevron-right"));
    next.classList.toggle("tourNext", !step.tryIt || done);
  };
  nextWords(false);
  next.addEventListener("click", function () {
    if (last) endTour(true);
    else goToTourStep(t.at + 1);
  });
  buttons.appendChild(next);
  b.appendChild(buttons);
  if (step.tryIt) {
    const [type, selector] = step.tryIt.on;
    const watch = function (event) {
      if (!event.target.closest || !event.target.closest(selector)) return;
      if (t.stopTry) t.stopTry();
      t.stopTry = null;
      setIconLabel(tryLine, "circle-check", "Nice! You did it.");
      tryLine.classList.add("done");
      nextWords(true);
      // (the last step of a tour that opens another part of Sunrise: that one's tour takes over)
      if (last) {
        t.leading = true;
        setTimeout(() => tourNow === t && endTour(true), 1500);
      } else
        setTimeout(function () {
          if (tourNow === t && t.steps[t.at] === step) goToTourStep(t.at + 1);
        }, 1100);
    };
    document.addEventListener(type, watch, true);
    t.stopTry = () => document.removeEventListener(type, watch, true);
  }
  placeTourBubble(el);
  if (!step.tryIt) next.focus({ preventScroll: true });
}
// Put the bubble under the thing (or above it, or beside it), on screen
function placeTourBubble(el) {
  const b = tourNow.bubble;
  const w = Math.min(320, window.innerWidth - 24);
  b.style.width = w + "px";
  const h = b.offsetHeight;
  // Phones: a bubble that isn't next to its thing goes at the bottom (just
  // above the tool dock or the menu), not over the middle of the drawing
  const phone = window.innerWidth < 600;
  let floor = window.innerHeight - 12;
  for (const bar of [document.querySelector("body.inEditor .studio-top #homeOptions"), document.querySelector("body.navOn #appNav")]) {
    if (bar && bar.offsetHeight > 0) floor = Math.min(floor, bar.getBoundingClientRect().top - 10);
  }
  let left;
  let top;
  if (!el) {
    left = (window.innerWidth - w) / 2;
    top = phone ? floor - h : (window.innerHeight - h) / 2;
  } else {
    const r = el.getBoundingClientRect();
    left = r.left + r.width / 2 - w / 2;
    if (r.bottom + 14 + h < window.innerHeight) top = r.bottom + 14;
    else if (r.top - 14 - h > 0) top = r.top - 14 - h;
    else {
      // No room above or below: beside it, or over the middle (phones: at the bottom)
      top = Math.max(12, Math.min(window.innerHeight - h - 12, r.top + r.height / 2 - h / 2));
      left = r.right + 14 + w < window.innerWidth ? r.right + 14 : r.left - 14 - w > 0 ? r.left - 14 - w : (window.innerWidth - w) / 2;
      if (phone && left === (window.innerWidth - w) / 2) top = floor - h;
    }
  }
  b.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, left)) + "px";
  b.style.top = Math.max(12, top) + "px";
}
function endTour(finished) {
  if (!tourNow) return;
  if (finished) markTourSeen(tourNow.name);
  if (tourNow.stopTry) tourNow.stopTry();
  tourNow.box.remove();
  tourNow.bubble.remove();
  tourNow = null;
}
// Escape skips; the window changing size moves the spotlight
document.addEventListener("keydown", function (event) {
  if (tourNow && event.key === "Escape") endTour(true);
});
window.addEventListener("resize", function () {
  if (tourNow) showTourStep();
});
// Account → "Show me around": the tour for where you are
function replayTour() {
  const account = document.getElementById("accountDialog");
  if (account && account.open) account.close();
  const name = tours[currentScreen] ? currentScreen : "apps";
  if (name === "apps" && currentScreen !== "apps") showApps();
  setTimeout(() => startTour(name), 300);
}

// ===== The Help centre =====
function openHelp() {
  for (const open of document.querySelectorAll("dialog[open]")) if (open.id !== "helpDialog") open.close();
  let dialog = document.getElementById("helpDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "helpDialog";
    document.body.appendChild(dialog);
  }
  dialog.textContent = "";
  const top = document.createElement("div");
  top.className = "helpTop";
  const h = document.createElement("h3");
  setIconLabel(h, "circle-help", "Help");
  const close = document.createElement("button");
  close.className = "roundButton";
  close.title = "Close";
  close.setAttribute("aria-label", "Close");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", () => dialog.close());
  top.append(h, close);
  const body = document.createElement("div");
  dialog.append(top, body);
  buildHelp(body, () => dialog.close(), true);
  if (!dialog.open) dialog.showModal();
}
// The lessons and the answers (in the Help window, and Account → Help).
// close() closes whatever window they're in; more = also What's new and
// the keyboard shortcuts at the bottom
function buildHelp(holder, close, more) {
  holder.textContent = "";
  const lessonTitle = document.createElement("h4");
  lessonTitle.className = "helpHeading";
  lessonTitle.textContent = "Lessons (they show you, step by step)";
  const list = document.createElement("div");
  list.className = "helpLessons";
  for (const lesson of lessons) {
    const card = document.createElement("button");
    card.className = "helpLesson";
    card.id = (more ? "lesson-" : "accountLesson-") + lesson.tour;
    const icon = document.createElement("span");
    icon.className = "helpIcon";
    icon.appendChild(iconElement(lesson.icon));
    const words = document.createElement("span");
    const name = document.createElement("b");
    name.textContent = lesson.name;
    const about = document.createElement("small");
    const forThisScreen = tours[lesson.tour].filter((step) => !step.media || window.matchMedia(step.media).matches);
    about.textContent = lesson.about + " (" + forThisScreen.length + " steps)";
    words.append(name, about);
    card.append(icon, words);
    if (tourSeen(lesson.tour)) {
      const done = iconElement("circle-check");
      done.classList.add("helpDone");
      card.appendChild(done);
    }
    card.addEventListener("click", function () {
      close();
      startLesson(lesson);
    });
    list.appendChild(card);
  }
  const askTitle = document.createElement("h4");
  askTitle.className = "helpHeading";
  askTitle.textContent = "How do I…?";
  const answers = document.createElement("div");
  answers.className = "helpAnswers";
  for (const [question, answer] of helpAnswers) {
    const item = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = question;
    const p = document.createElement("p");
    p.textContent = answer;
    item.append(summary, p);
    answers.appendChild(item);
  }
  holder.append(lessonTitle, list, askTitle, answers);
  if (!more) return;
  const extra = document.createElement("div");
  extra.className = "helpMore";
  const news = document.createElement("button");
  setIconLabel(news, "sparkles", "What's new");
  news.addEventListener("click", function () {
    close();
    openNews();
  });
  const keys = document.createElement("button");
  setIconLabel(keys, "keyboard", "Keyboard shortcuts");
  keys.addEventListener("click", function () {
    close();
    if (typeof openShortcuts === "function") openShortcuts();
    else document.getElementById("shortcutDialog").showModal();
  });
  extra.append(news, keys);
  holder.appendChild(extra);
}
// Play a lesson: go to its part of Sunrise first
async function startLesson(lesson) {
  if (lesson.screen === currentScreen) {
    startTour(lesson.tour);
    return;
  }
  if (lesson.screen === "editor") {
    // (a drawing has to be open: pick one, and the lesson starts)
    tourAfterOpen = "editor";
    if (currentScreen !== "home") await openApp("draw");
    tellUser("Open a drawing (or start a new one), and the drawing lesson starts.");
    return;
  }
  tourAfterOpen = lesson.screen;
  if (lesson.screen === "apps") showApps();
  else if (lesson.screen === "home") await openApp("draw");
  else await openApp(lesson.screen);
  if (tourAfterOpen === lesson.screen) {
    // (already there: showScreen didn't ask)
    tourAfterOpen = null;
    setTimeout(() => startTour(lesson.tour), 400);
  }
}

// ===== What's new =====
// Add to the top of this list with each update (and change newsVersion)
const newsVersion = "2026-12-17a";
const newsItems = [
  { icon: "trash-2", words: "Recently deleted: deleted drawings wait there for 7 days, so you can bring them back (Home page, next to Select)." },
  { icon: "send", words: "From your friends: post a drawing for your friends to see on their Home page. Give their posts a heart and comment." },
  { icon: "moon", words: "Quiet hours (Me → Settings → Feel): no sounds or buzzing for messages and calls at night." },
  { icon: "flower-2", words: "Colouring pages on the Home page: fill them in with the paint bucket." },
  { icon: "trophy", words: "Friends this week in Games (who won the most), challenge streaks with friends, and Rematch at the end of a game." },
  { icon: "trash-2", words: "Delete several drawings at once: Select (next to \"Search your drawings\" on the Home page), or hold a drawing down, then tap the ones to delete." },
  { icon: "paint-bucket", words: "The paint bucket fills right up to your lines now: no thin white ring left inside." },
  { icon: "image", words: "Tap a photo in a chat to see it big." },
  { icon: "lock", words: "Choose who can see your profile and who can send you friend requests, add a status line, pick a colour for your profile's top and a background (like Sunrise or Night sky), and hide when you're online: Me → Settings → Your profile." },
  { icon: "heart", words: "Tap a drawing on someone's profile to see it big and give it a heart. Profiles also show games played and won, badges, friends you both have, and when friends were last here." },
  { icon: "flag", words: "Report or block someone straight from their profile (the ⋮ button)." },
  { icon: "user", words: "Profiles: tap anyone's name or picture to see a few words about them, when they joined, their best art, and Add friend or Message. Set up yours in Me → Settings → Your profile." },
  { icon: "phone", words: "Tap a call message in a chat (like \"Missed voice call\") to call them back." },
  { icon: "maximize-2", words: "Games go full screen on phones and tablets: the button next to \"Games\"." },
  { icon: "message-circle", words: "New friends get a private chat straight away, and notifications are on unless you turn them off." },
  { icon: "phone-off", words: "Mute someone's calls (in your chat's ⋮ menu, or the bell button on their call): they don't ring for you on any device, and show in Notifications as missed." },
  { icon: "phone", words: "Calling someone and someone calling you now look the same: a slim bar at the top." },
  { icon: "bell", words: "Notifications: the bell next to your picture keeps missed calls, calls, game invites, drawings shared with you and friend requests for 3 days." },
  { icon: "phone-incoming", words: "A call coming in is now a slim bar at the top (with their picture, Decline and Accept), so it doesn't cover everything." },
  { icon: "palette", words: "Sharing a drawing sends your friend a message to say yes to (the Inbox on the home page is gone)." },
  { icon: "gamepad-2", words: "Games have a whole new look: a top bar with Home, Games and Friends, game cards with pictures, \"My Games\" with your wins and favourites, and a new screen for every game." },
  { icon: "swords", words: "Stick Brawl: rounds (first to 3 wins), much smoother stick people, and draw on the arena to get things: a line is a sword, a zigzag lightning, a circle a bomb, a box in the sky drops a block." },
  { icon: "shuffle", words: "Pass the Picture (3 or more players): see the chain as cards, Write → Draw → Guess, with a timeline beside it." },
  { icon: "user", words: "Change your display name (Account): it's what everyone sees. Your username stays the same." },
  { icon: "monitor-smartphone", words: "Your settings follow your account: log in on any device and it looks the way you set it. New: the background colour and the font." },
  { icon: "palette", words: "Settings (Account → Settings): pick Sunrise's main colour, your messages' colour, the chat's text size and background, light or dark, and turn message pop-ups, the message sound or animations off. Help has its own tab now." },
  { icon: "phone-incoming", words: "Calls ring on your phone or computer even when Sunrise is closed (with notifications on), with Answer and Decline. A call coming in fills the screen, like a phone." },
  { icon: "maximize-2", words: "The call window: drag it anywhere, resize it from the corner, or shrink it to one small line." },
  { icon: "bell", words: "New messages pop up at the top wherever you are in Sunrise, and the Apps buttons show how many you haven't read." },
  { icon: "swords", words: "New game: Stick Brawl! Knock your friends off the island (2 to 4 players), or practise against Sunrise." },
  { icon: "palette", words: "Draw & Guess: 3 guesses each turn, Easy, Medium and Hard words (harder = more points), up to 5 rounds, and a winner screen." },
  { icon: "circle-help", words: "Help: lessons that show you step by step (with \"Try it\" steps), and answers to \"How do I…?\"." },
  { icon: "check", words: "Accept a shared drawing and it opens straight away." },
  { icon: "maximize-2", words: "Smoother moving, resizing and turning (like Canva): round handles that stay the same size, side handles to stretch shapes, and a turn handle that clicks to 45° and 90°." },
  { icon: "trash-2", words: "Drag something right off the page and let go to delete it (Undo brings it back)." },
  { icon: "eye", words: "See-through: a see-through background (Home → Background), and Transparency for photos, stickers, shapes and text." },
  { icon: "stamp", words: "New tools: Lasso fill, Clone, Lighten and Darken." },
  { icon: "layers", words: "Layers: change how see-through a layer is, blend modes (like Multiply for shadows), alpha lock, Duplicate and Merge down. Drag rows to reorder them." },
  { icon: "ruler", words: "A ruler for straight lines, and a reference picture to look at while you draw (Tools)." },
  { icon: "gamepad-2", words: "Two new games: Finish the Drawing, and Pass the Picture with friends." },
  { icon: "flag", words: "Report a message or person if something isn't right. If 5 different people report someone, they can't send messages for a while." },
  { icon: "copy-check", words: "Pick several things on the canvas (or several of your messages) and delete them together." },
  { icon: "qr-code", words: "Share Sunrise with a QR code: friends just point their phone camera at it." },
  { icon: "gamepad-2", words: "Game invites: friends get a Join button (and a pop-up in 1-to-1 chats)." },
  { icon: "trophy", words: "The weekly challenge: post your drawing and vote for your friends' ones." },
  { icon: "wifi-off", words: "No internet? Your drawing is kept on this device and saved when you're back online." },
  { icon: "monitor-smartphone", words: "Everything fits better on phones and tablets." },
];
function newsKey() {
  return "sunrise-news-seen";
}
function markNewsSeen() {
  try {
    localStorage.setItem(newsKey(), newsVersion);
  } catch (problem) {
    // (fine)
  }
}
function maybeShowNews() {
  let seen = null;
  try {
    seen = localStorage.getItem(newsKey());
  } catch (problem) {
    return;
  }
  if (seen === newsVersion || window.sunriseNoTour) return;
  // Brand new here (never saw a tour)? They get the tour, not the news
  if (!tourSeen("apps")) return;
  setTimeout(function () {
    if (!document.querySelector("dialog[open]") && !tourNow) openNews();
  }, 600);
}
function openNews() {
  markNewsSeen();
  let dialog = document.getElementById("newsDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "newsDialog";
    dialog.innerHTML = '<h3></h3><ul class="newsList"></ul><div class="newsButtons"><button class="newsOk">Great!</button></div>';
    setIconLabel(dialog.querySelector("h3"), "sparkles", "What's new in Sunrise");
    dialog.querySelector(".newsOk").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector(".newsList");
  list.textContent = "";
  for (const item of newsItems) {
    const li = document.createElement("li");
    li.append(iconElement(item.icon), document.createTextNode(item.words));
    list.appendChild(li);
  }
  if (!dialog.open) dialog.showModal();
}
