// Read aloud: the phone or computer reads words out (its own voice: the
// words aren't sent anywhere). For people still learning to read.
// A speaker button on the tutorial's bubbles and the drawing lessons'
// steps, and "Read aloud" when you hold a message.

function canReadAloud() {
  return typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
}
let readingNow = null; // the words being read (or null)
function readAloud(words) {
  if (!canReadAloud() || !words) return;
  stopReading();
  const say = new SpeechSynthesisUtterance(String(words).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").slice(0, 600)); // (not the emoji names)
  say.rate = 0.95;
  say.lang = navigator.language || "en";
  say.onend = say.onerror = function () {
    if (readingNow === say) readingNow = null;
  };
  readingNow = say;
  speechSynthesis.speak(say);
}
function stopReading() {
  if (!canReadAloud()) return;
  readingNow = null;
  speechSynthesis.cancel();
}
// A small speaker button that reads what words() gives back
function readAloudButton(words, id) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "roundButton readAloudButton";
  if (id) b.id = id;
  b.title = "Read it to me";
  b.setAttribute("aria-label", "Read it to me");
  b.appendChild(iconElement("volume-2"));
  b.hidden = !canReadAloud();
  b.addEventListener("click", function (event) {
    event.stopPropagation();
    if (readingNow) stopReading();
    else readAloud(words());
  });
  return b;
}
