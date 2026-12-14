// The tutorial, the Help centre, and "What's new"
//
// The tutorial: chapters (welcome, your account, Home, how to draw, more
// drawing, chat, friends, games, staying safe). In each, bubbles point at
// things and explain them. Some steps are "Try it" steps: the bubble
// waits for you to do the thing (draw a line, pick a colour...) and then
// says "Nice!". Played all together, each chapter leads to the next.
// New people get a card asking if they'd like it (once on their account).
// Help centre: the whole tutorial or any chapter, any time, and answers to
// "How do I…?" (the Help buttons, and Account → Help).
//
// What's new: after an update, a small window lists what's new (once).
// People who are brand new get the tutorial card instead.

// ===== The tutorial =====
// One big tutorial, in chapters: how to draw, your account, and every part
// of Sunrise. New people are asked if they'd like it when they first log
// in (Start or Later); Help has it too, from the beginning or any chapter.
// Each chapter goes to its part of Sunrise first. (It used to be a short
// tour the first time you opened each part: the tutorial took its place.)
//
// A step: target (what to point at), title, words. Optional:
//   around: "parent"  point at the thing's box instead
//   tryIt: { words, on: [event, selector] }  wait until you do it
//   media: "(max-width: 1023px)"  only on screens this size (a step with
//     another one standing in for it on other sizes; Help counts only these)
const tours = {
  welcome: [
    { title: "Welcome to Sunrise!", words: "This tutorial shows you everything, a little at a time: how to draw, your account, friends, chat and games. Press Next to go on, or Stop any time (it's always in Help)." },
    { target: '#appNav [data-app="draw"]', title: "Home", words: "Your drawings, and everything to start a new one: templates, drawing lessons and colouring pages." },
    { target: '#appNav [data-app="chat"]', title: "Chat", words: "Message your friends and groups, send photos and voice messages, call each other, and start polls. A red number means new messages." },
    { target: '#appNav [data-app="games"]', title: "Games", words: "Drawing games to play on your own, or with friends: Draw & Guess, Draw Battle, Pass the Picture, Stick Brawl and more." },
    { target: '#appNav [data-app="dashboard"]', title: "Dashboard", words: "Today's challenge, your streak and badges, your friends' stories and posts, contests, comics, drawing requests and Your month." },
    { target: "#appNav .navMe", title: "Me", words: "Your account: your picture, notifications, settings, badges, Share Sunrise and Log out." },
    { media: "(min-width: 600px)", target: "#appNav .navHelp", title: "Help is always here", words: "This tutorial, any chapter of it, and answers to \"How do I…?\"." },
    { media: "(max-width: 599px)", target: "#homePage .helpButton", title: "Help is always here", words: "This tutorial, any chapter of it, and answers to \"How do I…?\"." },
  ],
  account: [
    { title: "Your account", words: "Everything about you is under Me. Here's what's there." },
    { target: "#appNav .navMe", title: "Me", words: "Open Me for your account. Add a picture of yourself (or a drawing), and change your display name: that's the name your friends see." },
    { title: "Your profile", words: "Me → Settings → Your profile: a status line (\"Drawing dragons\"), a few words about you, your best art, a banner across the top (one of your drawings, or a photo), colours and backgrounds, a frame for your picture and a colour for your name. Some are rewards: you unlock them with badges and levels." },
    { title: "Levels", words: "Drawing, challenges, games, posts and badges give you points. Points make your level go up, and it shows on your profile. Some picture frames move: you unlock them at levels 3, 6 and 10." },
    { title: "Who sees you", words: "Also in Your profile: who can see your profile (everyone, friends of friends, or only friends), who can send you friend requests, and whether friends see when you're online." },
    { title: "Notifications", words: "Me → Notifications → Turn on, so messages and calls reach you even when Sunrise is closed. On an iPhone or iPad, add Sunrise to your Home Screen first (Share → Add to Home Screen)." },
    { title: "Settings", words: "Me → Settings: a seasonal theme (Christmas, Halloween, Easter, Valentine's Day, New Year, or Match the time of year), light or dark, Sunrise's main colour, your messages' colour, the chat's text size and background, message sounds and pop-ups, and calmer animations." },
    { title: "Quiet hours and breaks", words: "Quiet hours: no sounds or buzzing at night. Take-a-break reminder: after an hour (or 30 minutes, or 2 hours) Sunrise suggests a break. Both are in Settings → Feel." },
    { title: "Your status", words: "Me → Account → Your status: Online, Busy or Do not disturb (friends see it as the colour of your dot). Do not disturb: no pop-ups, sounds or ringing." },
    { title: "Family view", words: "Me → Account → Family view: a parent or guardian can link with a code you make. They see how long you use Sunrise and who your friends are, and can set your breaks and quiet hours. They can't read your messages." },
    { title: "Your settings follow you", words: "Log in on another phone or computer and your settings, drawings and chats are all there. Log out is at the bottom of Me." },
  ],
  home: [
    { target: "#templateList", around: "parent", title: "Start something new", words: "Each card starts a new drawing: a blank page, a phone-shaped one, a birthday card, a comic strip and more." },
    { target: "#learnList", around: "parent", title: "Learn to draw", words: "Step-by-step lessons: draw a cat, an owl, a turtle, a rocket or a butterfly. Each step shows faint lines to draw over." },
    { target: "#colouringList", around: "parent", title: "Colouring pages", words: "Outlines to fill with the paint bucket. \"From a photo\" turns one of your photos into a colouring page. At Christmas and Halloween there are extra ones." },
    { target: "#drawingList", around: "parent", title: "My drawings", words: "Everything you draw is saved here by itself. Search them, put them in folders, and the ⋯ on a card renames, copies, posts or deletes it." },
    { target: "#pickDrawingsButton", title: "Select, Save all, Make a book", words: "Select picks several drawings to delete at once. Save all downloads them as pictures. Make a book turns some of them into a PDF book to print." },
    { target: "#binButton", title: "Recently deleted", words: "Deleted drawings wait here for 7 days, in case you change your mind." },
    { target: '#appNav [data-app="dashboard"]', title: "The Dashboard", words: "Challenges, your streak, badges, stories and your friends' posts are on the Dashboard, under Games in the menu. The chapter \"The Dashboard and friends\" shows them." },
  ],
  drawing: [
    { title: "How to draw", words: "Let's try the main things, one at a time, on this new drawing. You can't break anything: Undo fixes every mistake." },
    { target: "#brushTool", title: "The brush", words: "The brush is picked already.", tryIt: { words: "Draw a line on the page.", on: ["pointerup", "#stage"] } },
    { media: "(min-width: 600px)", target: "#brushColour", title: "Colours", words: "", tryIt: { words: "Pick a new colour, then draw again.", on: ["input", "#brushColour"] } },
    { media: "(min-width: 600px)", target: "#brushSize", title: "Thick or thin", words: "Slide it, or type a number from 1 to 100.", tryIt: { words: "Change how thick the brush is.", on: ["input", "#brushSize"] } },
    { media: "(max-width: 599px)", target: "#dockColour", title: "Colours and sizes", words: "Your colour. Tap it to change the colour, how thick the brush is, and how see-through.", tryIt: { words: "Tap it and pick a new colour.", on: ["input", "#brushColour"] } },
    { target: "#undoButton", title: "Undo", words: "Made a mistake? Undo takes back the last thing (Redo puts it back). Keys: Ctrl+Z and Ctrl+Y.", tryIt: { words: "Press Undo.", on: ["click", "#undoButton"] } },
    { target: "#eraserTool", title: "The eraser", words: "Rubs out what you drew. It works on the drawing, not on things you inserted (move those off the page instead)." },
    { target: "#fillTool", title: "The paint bucket", words: "Tap inside a shape to fill it with your colour, right up to the lines. Great for colouring pages." },
    { target: "#selectTool", title: "Select", words: "Draw a loop round part of your drawing, then move, resize, turn, flip, copy or delete it." },
    { target: "#eraserTool", around: "parent", title: "More tools", words: "Smudge, Blur, the colour picker, shapes and more. Point at a tool (or hold it) to see its name and its key." },
  ],
  moredrawing: [
    { title: "More drawing", words: "Now the extras: photos, stickers, text, layers, special brushes and sharing." },
    { media: "(min-width: 600px)", target: "#insertButton", title: "Insert", words: "Photos, stickers, shapes and text go on top of your drawing, and you can move them any time." },
    { media: "(max-width: 599px)", target: "#dockInsert", title: "Insert", words: "Photos, stickers, shapes and text go on top of your drawing, and you can move them any time." },
    { target: "#cursorTool", title: "Move, resize, turn", words: "With the Cursor, tap something you inserted: drag it to move it, drag a round corner to resize it, and the top handle to turn it. Drag it right off the page to delete it." },
    { media: "(min-width: 1024px)", target: "#layerList", around: "parent", title: "Layers", words: "Like see-through sheets on top of each other. Drag rows to put things in front or behind; the ⋯ on a layer changes how see-through it is." },
    { media: "(max-width: 1023px)", target: "#panelButton", title: "Layers", words: "Like see-through sheets on top of each other. This button opens them (and the settings of the thing you picked)." },
    { media: "(min-width: 600px)", target: "#toolsButton", title: "Tools", words: "20 brushes (Pencil, Watercolour, Neon, Rainbow… and Gold and Galaxy, which you unlock), Steady lines, pen pressure, Mirror and Kaleidoscope (draw a snowflake!), the ruler, guides, a picture to copy from, and animation." },
    { media: "(max-width: 599px)", target: "#dockTools", title: "Tools", words: "20 brushes (Pencil, Watercolour, Neon, Rainbow… and Gold and Galaxy, which you unlock), Steady lines, pen pressure, Mirror and Kaleidoscope (draw a snowflake!), the ruler, guides, a picture to copy from, and animation." },
    { title: "Animation", words: "In Tools: add frames, see the last one faintly (onion skin), press Play, and save it as a GIF or a video." },
    { media: "(min-width: 1024px)", target: "#shareDrawingButton", title: "Draw together", words: "Share a drawing with friends: you can all draw on it at the same time and see each other's pointers, leave comments, and watch a time-lapse." },
    { media: "(min-width: 1024px)", target: "#savePictureButton", title: "Save a picture", words: "Save your drawing as a picture (PNG, JPG, PDF or SVG), send it to a chat, or make it a sticker. Your drawing itself is saved in Sunrise by itself." },
    { media: "(min-width: 1024px)", target: "#sideTabChat", title: "Chat while you draw", words: "Your chats are in this tab, next to Layers." },
    { media: "(max-width: 1023px)", target: "#editorMoreButton", title: "More", words: "Share the drawing with friends (you can all draw on it at once), save it as a picture, chat while you draw, or clear it." },
    { target: "#homePageButton", title: "Back to Home", words: "This takes you back to all your drawings. Press ? any time to see every keyboard shortcut." },
  ],
  chat: [
    { target: "#chatsTab", title: "Your chats", words: "All your chats, newest first. A number means messages you haven't read." },
    { target: "#friendsTab", title: "Friends", words: "Add friends by their username, and answer friend requests. \"People you might know\" are friends of your friends.", tryIt: { words: "Open Friends.", on: ["click", "#friendsTab"] } },
    { target: "#addFriendForm", title: "Add a friend", words: "Type a friend's username here and press Send request. Or press My QR code: a friend points their phone camera at it to add you." },
    { target: "#groupsTab", title: "Groups", words: "Chat with several friends at once (the + button makes a group). In a group, the ⋮ menu starts a poll: a question everyone answers." },
    { target: "#messageInput", around: "parent", title: "Messages", words: "Open a chat and type here. Next to it: photos and videos, emoji, and the microphone for a voice message. No internet? Your message waits and sends itself when you're back online." },
    { target: "#doodleButton", title: "Doodles and stickers", words: "The pencil: draw a quick doodle and send it, or send one of your stickers (make them from your drawings: Save Picture → Make a sticker)." },
    { title: "Hold a message", words: "Press and hold a message (or right-click it) to react, reply, edit, pin it at the top of the chat, have it read aloud, save a photo as a sticker, delete it, or report it. \"Select messages\" deletes several at once." },
    { target: "#chatHeader", title: "Calls", words: "In a chat with a friend, the phone and camera buttons up here start a voice or video call." },
    { title: "More in chats", words: "A chat's ⋮: Pin to top, or Archive it out of the way. Hold a message → Forward. In a group, type @ to mention someone (they're told even if they muted it). The pencil → Send later. While recording a voice message, try a voice effect: Robot, Chipmunk or Giant." },
    { target: "#searchTab", title: "Search", words: "Find any message in your chats. (Messages are kept for 7 days.)" },
  ],
  together: [
    { title: "The Dashboard and friends", words: "The Dashboard is where your challenges, streak and friends are. Sunrise is more fun together: here's everything you can do with friends." },
    { target: "#funBar", title: "Challenges and more", words: "Today's challenge, your streak (days in a row you drew: draw on 3 days in a week to earn a streak freeze, which saves your streak if you miss a day), badges, the weekly challenge, contests and comics with friends, drawing requests, and Your month." },
    { title: "Stories", words: "The circles at the top of the Dashboard: your friends' stories (drawings they posted for 24 hours). Tap one to watch, and reply or react. The + on yours adds a drawing to your story." },
    { target: "#feedSection", title: "Post and remix", words: "Post a drawing for your friends (it stays 30 days). On a friend's post: a heart, a comment, or Remix to draw on your own copy of it." },
    { target: "#funBar", title: "Contests, comics and requests", words: "Contests: pick a theme and some friends, everyone draws it, then votes. Comics: each of you draws the next panel, in turn. Drawing requests: ask a friend \"Draw me a dragon!\" and they send it back." },
    { title: "Draw together, live", words: "In a drawing, Share it with friends and you all draw on it at the same time. Or Watch me: friends watch you draw, live, and send emoji." },
    { title: "Profiles", words: "Tap anyone's name or picture for their profile: their status, level, best art, badges and games, and friends you both have." },
    { title: "Close friends", words: "A friend's ⋮ menu → Add to close friends. Then a post, or your status, can be for your close friends only." },
  ],
  games: [
    { target: ".gameCards", title: "Pick a game", words: "Some you play on your own (Speed Sketch, Trace It, Memory Draw, Finish the Drawing), some with friends from one of your chats." },
    { target: "#game-guess", title: "Draw & Guess", words: "Take turns: one draws a secret word, everyone else has 3 guesses. Harder words are worth more points." },
    { target: "#game-spot", title: "Spot the Difference", words: "One of you draws a picture, then changes a few things. Everyone else races to find the differences." },
    { target: "#game-battle", title: "Draw Battle", words: "Everyone draws the same word in 60 seconds, then votes for the best one. Or play in Teams: each team draws together, then gives the other team stars." },
    { target: "#game-pass", title: "Pass the Picture", words: "Write something, the next person draws it, the next guesses it… and see how it changes!" },
    { target: "#game-stick", title: "Stick Brawl", words: "Stick people fight on floating islands. Knock your friends off the edge! Practise against Sunrise first." },
    { title: "Playing with friends", words: "Pick a game, pick a chat, then press \"Invite friends\": they get a Join button that takes them straight into the game." },
    { target: ".myGames", title: "My Games", words: "Your wins, your best scores, and Friends this week (who won the most)." },
  ],
  safety: [
    { title: "Staying safe", words: "Sunrise is for having fun with friends. A few things keep it that way." },
    { title: "Report and block", words: "Hold a message → Report, or ⋮ → Report or Block on someone. Nobody is told who reported them. If several people report someone, they can't send messages for a while, and the person who runs Sunrise looks at it." },
    { title: "Rude words", words: "Rude words are starred out (****) before anyone sees them, in messages, comments, titles and profiles." },
    { title: "Only friends", words: "Only friends can message you, call you, or see your drawings. You choose who can see your profile and send you friend requests (Me → Settings → Your profile)." },
    { title: "Take breaks", words: "Sunrise reminds you to take a break after a while. You can change how long, or turn it off, in Settings → Feel." },
    { target: "#appNav .navMe", title: "That's everything!", words: "You've seen all of Sunrise. Have fun drawing! The tutorial, and answers to \"How do I…?\", are always in Help." },
  ],
};
// The chapters, in order (Help lists them; the whole tutorial plays them
// one after another)
const lessons = [
  { tour: "welcome", icon: "map", name: "Welcome to Sunrise", about: "The menu: Home, Chat, Games, Dashboard, Me and Help.", screen: "home" },
  { tour: "account", icon: "user", name: "Your account", about: "Your picture, profile, privacy, notifications and settings.", screen: "home" },
  { tour: "home", icon: "house", name: "Your Home page", about: "Templates, drawing lessons, colouring pages and your drawings.", screen: "home" },
  { tour: "drawing", icon: "pencil", name: "How to draw", about: "Try the brush, colours, sizes, Undo, the eraser, the paint bucket and Select.", screen: "editor" },
  { tour: "moredrawing", icon: "layers", name: "More drawing", about: "Photos, stickers, text, layers, brushes, Kaleidoscope, animation, sharing.", screen: "editor" },
  { tour: "chat", icon: "messages-square", name: "Friends and chat", about: "Friends, groups, messages, polls, pins and calls.", screen: "chat" },
  { tour: "together", icon: "users", name: "The Dashboard and friends", about: "Challenges, streaks, stories, posts and remixes, contests, comics, requests, drawing together.", screen: "dashboard" },
  { tour: "games", icon: "gamepad-2", name: "Games", about: "Every game, Draw Battle teams, and playing with friends.", screen: "games" },
  { tour: "safety", icon: "shield-alert", name: "Staying safe", about: "Reporting, blocking, rude words, privacy and breaks.", screen: "home" },
];
let tutorialRun = null; // { at } while the whole tutorial is playing (the chapter number)

// "How do I…?" in the Help centre
const helpAnswers = [
  ["Undo a mistake", "Press Undo (the curved arrow at the top), or Ctrl+Z. Redo is Ctrl+Y."],
  ["Add a friend with a QR code", "Chat → Friends → My QR code. Your friend points their phone camera at it: Sunrise opens and asks to send you a friend request."],
  ["Share a speed paint", "In a drawing: Time-lapse (Tools, or ⋯) → Share speed paint. A short video of how you drew it, to send to a chat or save."],
  ["Stop alerts for a while", "Me → Account → Your status → Do not disturb. No pop-ups, sounds or ringing (and your phone isn't buzzed) until you change it."],
  ["Have something read to me", "Press the speaker on the tutorial's bubbles or a drawing lesson's steps. In a chat, hold a message → Read aloud."],
  ["Send a doodle or a sticker", "In a chat, press the pencil next to the emoji: Draw a doodle, or Send a sticker. Make stickers from a drawing (Save Picture → Make a sticker), or hold a photo in a chat → Save as sticker."],
  ["Link a parent's account (Family view)", "On the child's account: Me → Account → Family view → Make a code. The grown-up types it on their own account (same place). Only the grown-up can unlink."],
  ["Learn to draw something", "Home → Learn to draw: pick a lesson. Each step shows faint red lines to draw over; press Next step when you've drawn it."],
  ["Pin a message, or start a poll", "Hold a message → Pin: it shows at the top of the chat. In a group chat, ⋮ → Start a poll: a question with 2 to 4 choices."],
  ["Ask a friend to draw something", "Dashboard → Drawing requests → pick a friend, say what to draw, and Ask. When they send it back, Keep it adds it to your drawings."],
  ["Make a comic with friends", "Dashboard → Comics with friends → Start a comic: a title, how many panels, and your friends. You draw the first panel, then each friend draws the next."],
  ["Print my drawings as a book", "Home → Make a book (next to Save all): pick the drawings and give it a name. You get a PDF with a cover and one drawing on each page."],
  ["Unlock the Gold and Galaxy brushes", "They're rewards: earn 5 badges for Gold, and draw 7 days in a row for Galaxy. The Badges window shows every reward and how to get it."],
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
// showScreen calls this. New here? Once you've logged in, a card asks if
// you'd like the tutorial (once on your account). A chapter waiting for
// its part of Sunrise starts there. Otherwise, maybe "What's new"
function maybeShowTour(screen) {
  if (window.sunriseNoTour || !currentUser) return;
  if (tourAfterOpen && tourAfterOpen.screen === screen) {
    const name = tourAfterOpen.tour;
    tourAfterOpen = null;
    setTimeout(() => currentScreen === screen && startTour(name), 400);
    return;
  }
  // Somewhere else in Sunrise: a chapter that was going stops
  if (tourNow && !tourNow.leading) endTour(false, true);
  if (!["home", "chat", "games"].includes(screen)) return;
  setTimeout(async function () {
    if (typeof accountLookReady !== "undefined") await Promise.race([accountLookReady, new Promise((r) => setTimeout(r, 4000))]);
    if (currentScreen !== screen || tourNow || tutorialRun || document.querySelector("dialog[open]") || document.getElementById("tutorialOffer")) return;
    // (people who were here before the tutorial get "What's new" instead:
    // it says where the tutorial is)
    if (!tourSeen("offer") && !tourSeen("apps")) offerTutorial();
    else if (screen === "home") maybeShowNews();
  }, 500);
}
// "Would you like the tutorial?" (Start, or Later: it's in Help too)
function offerTutorial() {
  markTourSeen("offer");
  markNewsSeen(); // (the tutorial shows everything: no "What's new" as well)
  const card = document.createElement("div");
  card.id = "tutorialOffer";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-labelledby", "tutorialOfferTitle");
  const title = document.createElement("b");
  title.id = "tutorialOfferTitle";
  setIconLabel(title, "sparkles", "Welcome to Sunrise!");
  const words = document.createElement("p");
  words.textContent = "Would you like the tutorial? It shows you how to draw, your account and everything in Sunrise, in " + lessons.length + " short chapters (about 10 minutes). You can stop any time, and it's always in Help.";
  const buttons = document.createElement("div");
  buttons.className = "tourButtons";
  const later = document.createElement("button");
  later.id = "tutorialLater";
  later.textContent = "Later";
  later.addEventListener("click", () => card.remove());
  const go = document.createElement("button");
  go.id = "tutorialStart";
  go.className = "tourNext";
  setIconLabel(go, "play", "Start the tutorial");
  go.addEventListener("click", function () {
    card.remove();
    startTutorial(0);
  });
  buttons.append(later, go);
  card.append(title, words, buttons);
  document.body.appendChild(card);
  go.focus({ preventScroll: true });
}
// The whole tutorial, from a chapter on (each one leads to the next)
function startTutorial(from) {
  tutorialRun = { at: from || 0 };
  startLesson(lessons[tutorialRun.at]);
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
  const chapter = lessons.findIndex((l) => l.tour === t.name);
  count.textContent = (tutorialRun && chapter >= 0 ? "Chapter " + (chapter + 1) + " of " + lessons.length + ": " + lessons[chapter].name + " · " : "") + (t.at + 1) + " of " + t.steps.length;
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
  // (a speaker: reads the step out, readaloud.js)
  b.appendChild(readAloudButton(() => step.title + ". " + (step.words || "") + (step.tryIt ? " Try it: " + step.tryIt.words : ""), "tourRead"));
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
  skip.textContent = tutorialRun ? "Stop the tutorial" : "Stop";
  skip.className = "tourSkip";
  skip.addEventListener("click", () => endTour(true, true));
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
    const more = tutorialRun && chapter >= 0 && chapter + 1 < lessons.length; // (the tutorial: on to the next chapter)
    if (last && more) next.append(document.createTextNode(step.tryIt && !done ? "Skip: next chapter " : "Next chapter "), iconElement("chevron-right"));
    else if (last) setIconLabel(next, "check", step.tryIt && !done ? "Skip" : tutorialRun ? "Finish" : "Got it");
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
// finished = it was seen to the end (or skipped on purpose). stopAll = the
// whole tutorial stops; otherwise, in the tutorial, the next chapter starts
function endTour(finished, stopAll) {
  if (!tourNow) return;
  const name = tourNow.name;
  if (finished) markTourSeen(name);
  if (tourNow.stopTry) tourNow.stopTry();
  tourNow.box.remove();
  tourNow.bubble.remove();
  tourNow = null;
  if (stopAll || !finished) {
    tutorialRun = null;
    return;
  }
  if (!tutorialRun) return;
  const at = lessons.findIndex((l) => l.tour === name);
  if (at < 0 || at + 1 >= lessons.length) {
    tutorialRun = null;
    markTourSeen("tutorial");
    return;
  }
  tutorialRun.at = at + 1;
  startLesson(lessons[at + 1]);
}
// Escape skips; the window changing size moves the spotlight
document.addEventListener("keydown", function (event) {
  if (tourNow && event.key === "Escape") endTour(true, true);
});
window.addEventListener("resize", function () {
  if (tourNow) showTourStep();
});
// Account → "Show me around": the chapter for where you are
function replayTour() {
  const account = document.getElementById("accountDialog");
  if (account && account.open) account.close();
  const name = { editor: "drawing", chat: "chat", games: "games" }[currentScreen] || "welcome";
  tutorialRun = null;
  startLesson(lessons.find((l) => l.tour === name));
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
  lessonTitle.textContent = "The tutorial (it shows you, step by step)";
  // The whole tutorial, or any chapter of it
  const all = document.createElement("button");
  all.type = "button";
  all.className = "helpTutorialAll";
  all.id = (more ? "" : "account") + "tutorialFromStart";
  setIconLabel(all, "play", tourSeen("tutorial") ? "Play the whole tutorial again" : "Start the tutorial from the beginning");
  all.addEventListener("click", function () {
    close();
    startTutorial(0);
  });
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
      tutorialRun = null; // (just this chapter)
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
  holder.append(lessonTitle, all, list, askTitle, answers);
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
// Play a chapter: go to its part of Sunrise first. The drawing chapters
// need a drawing open: they start a new one to practise on
async function startLesson(lesson) {
  if (tourNow) {
    const t = tourNow;
    if (t.stopTry) t.stopTry();
    t.box.remove();
    t.bubble.remove();
    tourNow = null;
  }
  if (lesson.screen === "editor") {
    if (currentScreen !== "editor") {
      if (currentScreen !== "home") await openApp("draw");
      const before = currentDrawing;
      await startFromTemplate(templates[0], null);
      if (currentScreen !== "editor" || !currentDrawing || currentDrawing === before) {
        tutorialRun = null;
        tellUser("Delete a drawing first", { words: "You have the most drawings you can have. Delete one, then the drawing chapters can start a new drawing for you to practise on." });
        return;
      }
      currentDrawing.title = "Tutorial drawing";
      document.getElementById("drawingTitle").value = currentDrawing.title;
      scheduleAutosave();
    }
    setTimeout(() => currentScreen === "editor" && startTour(lesson.tour), 600);
    return;
  }
  if (lesson.screen === "home" && currentScreen === "home" && homeView === "dashboard") await openApp("draw"); // (Home itself, not the Dashboard)
  if (currentScreen === lesson.screen) {
    setTimeout(() => startTour(lesson.tour), 300);
    return;
  }
  // (the Dashboard is part of the Home page: the "home" screen)
  if (lesson.screen === "dashboard") {
    if (currentScreen === "editor") await goHome();
    await openApp("dashboard");
    setTimeout(() => startTour(lesson.tour), 400);
    return;
  }
  tourAfterOpen = { screen: lesson.screen, tour: lesson.tour };
  if (currentScreen === "editor" && lesson.screen === "home") await goHome();
  else if (lesson.screen === "home") await openApp("draw");
  else await openApp(lesson.screen);
  if (tourAfterOpen && currentScreen === lesson.screen) {
    // (showScreen didn't ask: start it here)
    tourAfterOpen = null;
    setTimeout(() => startTour(lesson.tour), 400);
  }
}

// ===== What's new =====
// Add to the top of this list with each update (and change newsVersion)
const newsVersion = "2026-12-19a";
const newsItems = [
  { icon: "map", words: "A whole tutorial: how to draw, your account and everything in Sunrise, in 9 short chapters. It's in Help." },
  { icon: "pencil", words: "Learn to draw on the Home page: step-by-step lessons (a cat, an owl, a turtle, a rocket, a butterfly)." },
  { icon: "frame", words: "Comics with friends (each of you draws a panel) and drawing requests (\"Draw me a dragon!\"), on the Home page." },
  { icon: "users", words: "People you might know in Chat → Friends, and Teams in Draw Battle." },
  { icon: "file-text", words: "Make a book of your drawings (a PDF to print), next to Save all." },
  { icon: "sparkles", words: "Rewards: unlock the Gold and Galaxy brushes and new profile looks with badges. And at Christmas and Halloween, there's a little extra." },
  { icon: "sun", words: "A take-a-break reminder (Me → Settings → Feel)." },
  { icon: "bar-chart-3", words: "Polls and pinned messages in chats, contests with friends, Draw Battle, Your month, Kaleidoscope, and colouring pages from your photos." },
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
  // Brand new here? They get the tutorial, not the news
  if (!tourSeen("apps") && !tourSeen("offer")) return;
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
