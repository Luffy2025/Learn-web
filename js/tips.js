// Quick info: what a button does, in a small bubble.
//   Computers: point at it (with the mouse) for a moment.
//   Phones and tablets: hold it down. Letting go then doesn't press it,
//   so holding is a safe way to find out. A quick tap works as always.
// The words are the button's title (or, for a button with only an icon,
// its name). While the bubble shows, the browser's own slow tooltip is
// kept away (the title is put back afterwards).
// Things you hold down on purpose are left alone: Stick Brawl's buttons,
// the drawing, game boards, chat messages (they have their own menu).

const tipSelector = "button, a[href], [role=button], select, summary, label.swatch, input[type=color], .profileBadge";
const tipSkip = ".stickPad, .padBox, #stage, #canvasBox, .bubble, .canvasItem, [data-no-tip]";
const tipHoverWait = 450; // (ms) pointing
const tipHoldWait = 500; // (ms) holding down
let tipBox = null; // the bubble
let tipFor = null; // the button it's showing for
let tipPending = null; // the button we're waiting to show it for
let tipTimer = null;
let tipHideTimer = null;
let tipHold = null; // { el, x, y, shown } while a finger is down
let tipSwallowUntil = 0; // (a hold showed the bubble: the click after it doesn't count)

function tipTarget(node) {
  const el = node && node.closest ? node.closest(tipSelector) : null;
  if (!el || el.closest(tipSkip) || el.closest("#quickTip")) return null;
  return el;
}
// What it says: the title, or the name of a button that's only an icon
function tipText(el) {
  const title = (el.getAttribute("title") || el.dataset.tipTitle || "").trim();
  if (title) return title;
  const name = (el.getAttribute("aria-label") || "").trim();
  const seen = (el.textContent || "").replace(/\s+/g, " ").trim();
  return name && name.toLowerCase() !== seen.toLowerCase() ? name : "";
}
// The browser's own tooltip would show too: keep the title away while ours shows
function tipTakeTitle(el) {
  if (el.hasAttribute("title")) {
    el.dataset.tipTitle = el.getAttribute("title");
    el.removeAttribute("title");
  }
}
function tipGiveTitle(el) {
  if (!el || el.dataset.tipTitle === undefined) return;
  if (!el.hasAttribute("title")) el.setAttribute("title", el.dataset.tipTitle); // (unless Sunrise gave it a new one meanwhile)
  delete el.dataset.tipTitle;
}

function showTip(el) {
  const words = tipText(el);
  if (!words || !el.isConnected) return;
  const top = "popover" in HTMLElement.prototype; // (on top of open windows too)
  if (!tipBox) {
    tipBox = document.createElement("div");
    tipBox.id = "quickTip";
    tipBox.setAttribute("role", "tooltip");
    if (top) tipBox.popover = "manual";
  }
  // (older browsers: inside the open window, so it isn't hidden behind it)
  const host = top ? document.body : el.closest("dialog") || document.body;
  if (tipBox.parentElement !== host) host.appendChild(tipBox);
  tipBox.textContent = words;
  tipBox.style.left = "0px";
  tipBox.style.top = "0px";
  if (top) {
    if (tipBox.matches(":popover-open")) tipBox.hidePopover();
    tipBox.showPopover();
  } else tipBox.hidden = false;
  // Above the button (below it if there's no room), never off the screen
  const r = el.getBoundingClientRect();
  const b = tipBox.getBoundingClientRect();
  let x = r.left + r.width / 2 - b.width / 2;
  x = Math.max(8, Math.min(window.innerWidth - b.width - 8, x));
  let y = r.top - b.height - 8;
  if (y < 8) y = r.bottom + 8;
  tipBox.style.left = Math.round(x) + "px";
  tipBox.style.top = Math.round(y) + "px";
  tipFor = el;
}
function hideTip() {
  clearTimeout(tipTimer);
  clearTimeout(tipHideTimer);
  if (tipBox) {
    if (tipBox.popover) {
      if (tipBox.matches(":popover-open")) tipBox.hidePopover();
    } else tipBox.hidden = true;
  }
  tipGiveTitle(tipFor);
  tipGiveTitle(tipPending);
  tipFor = null;
  tipPending = null;
}

// ----- Computers: pointing -----
document.addEventListener("pointerover", function (event) {
  if (event.pointerType !== "mouse") return;
  const el = tipTarget(event.target);
  if (el === tipFor || el === tipPending) return;
  hideTip();
  if (!el || !tipText(el)) return;
  tipTakeTitle(el);
  tipPending = el;
  tipTimer = setTimeout(function () {
    if (tipPending === el) showTip(el);
  }, tipHoverWait);
});
document.addEventListener("pointerout", function (event) {
  if (event.pointerType !== "mouse") return;
  const el = tipFor || tipPending;
  if (el && !(event.relatedTarget && el.contains(event.relatedTarget))) hideTip();
});

// ----- Phones and tablets: holding down -----
document.addEventListener(
  "pointerdown",
  function (event) {
    hideTip();
    tipHold = null;
    if (event.pointerType === "mouse") return; // (a click: no bubble)
    const el = tipTarget(event.target);
    if (!el || !tipText(el)) return;
    const hold = { el, x: event.clientX, y: event.clientY, shown: false };
    tipHold = hold;
    tipTimer = setTimeout(function () {
      if (tipHold !== hold) return;
      showTip(el);
      hold.shown = true;
    }, tipHoldWait);
  },
  true,
);
document.addEventListener(
  "pointermove",
  function (event) {
    if (!tipHold || tipHold.shown) return;
    if (Math.hypot(event.clientX - tipHold.x, event.clientY - tipHold.y) > 10) {
      clearTimeout(tipTimer); // (scrolling, not holding)
      tipHold = null;
    }
  },
  true,
);
for (const what of ["pointerup", "pointercancel"])
  document.addEventListener(
    what,
    function (event) {
      if (!tipHold) return;
      if (tipHold.shown) {
        tipHideTimer = setTimeout(hideTip, 1600); // (long enough to read)
        // (the click the browser sends straight after letting go: only then)
        if (event.type === "pointerup") tipSwallowUntil = Date.now() + 600;
      } else clearTimeout(tipTimer);
      tipHold = null;
    },
    true,
  );
// After a hold, letting go doesn't press the button
document.addEventListener(
  "click",
  function (event) {
    if (Date.now() > tipSwallowUntil) return;
    tipSwallowUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  true,
);
// (and no phone menu for holding it)
document.addEventListener(
  "contextmenu",
  function (event) {
    if (tipHold || Date.now() < tipSwallowUntil) event.preventDefault();
  },
  true,
);

// Anything else happening: the bubble goes
window.addEventListener("scroll", hideTip, true);
window.addEventListener("resize", hideTip);
document.addEventListener("keydown", hideTip, true);
