// Quick info bubbles (tips.js): point at a button (computers), hold it down (touch)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, el, kind, extra) => {
  const r = el.getBoundingClientRect();
  return new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 7, pointerType: kind, isPrimary: true }, extra || {}));
};
const tipShowing = () => { const t = $("quickTip"); return !!t && t.matches(":popover-open") && t.getBoundingClientRect().width > 0; };
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("draw"); await wait(200);
    // A test button, so we can count presses
    let pressed = 0;
    const b = document.createElement("button");
    b.title = "Does a test thing";
    b.textContent = "Test";
    b.style.cssText = "position: fixed; left: 300px; top: 300px; z-index: 999; width: 100px; height: 44px";
    b.addEventListener("click", () => pressed++);
    document.body.appendChild(b);
    // ----- Computers: pointing -----
    b.dispatchEvent(PE("pointerover", b, "mouse"));
    check(!b.hasAttribute("title"), "pointing: the browser's own slow tooltip is kept away (title taken off)");
    await wait(150);
    check(!tipShowing(), "…not straight away");
    await wait(450);
    check(tipShowing() && $("quickTip").textContent === "Does a test thing", "after a moment: the bubble says what it does");
    const tr = $("quickTip").getBoundingClientRect(), br = b.getBoundingClientRect();
    check(tr.bottom <= br.top && Math.abs(tr.left + tr.width / 2 - (br.left + br.width / 2)) < 2, "…just above the button, in the middle");
    b.dispatchEvent(PE("pointerout", b, "mouse", { relatedTarget: document.body }));
    check(!tipShowing() && b.getAttribute("title") === "Does a test thing", "moving away: it goes, and the title is back");
    // a click with the mouse works, and no bubble
    b.dispatchEvent(PE("pointerdown", b, "mouse")); b.dispatchEvent(PE("pointerup", b, "mouse")); b.click(); await wait(600);
    check(pressed === 1 && !tipShowing(), "a mouse click presses it (no bubble)");
    // ----- Touch: holding -----
    b.dispatchEvent(PE("pointerdown", b, "touch")); await wait(700);
    check(tipShowing() && $("quickTip").textContent === "Does a test thing", "holding it down (touch): the bubble");
    b.dispatchEvent(PE("pointerup", b, "touch")); b.click(); await wait(50);
    check(pressed === 1, "…and letting go doesn't press it");
    await wait(1800);
    check(!tipShowing(), "…the bubble goes by itself");
    b.dispatchEvent(PE("pointerdown", b, "touch")); await wait(120); b.dispatchEvent(PE("pointerup", b, "touch")); b.click(); await wait(600);
    check(pressed === 2 && !tipShowing(), "a quick tap presses it, as always (no bubble)");
    b.dispatchEvent(PE("pointerdown", b, "touch")); await wait(100);
    b.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 330, clientY: 360, pointerId: 7, pointerType: "touch" })); await wait(600);
    check(!tipShowing(), "moving your finger (scrolling): no bubble");
    b.dispatchEvent(PE("pointercancel", b, "touch"));
    // An icon-only button: its name
    const icon = document.createElement("button");
    icon.setAttribute("aria-label", "Zoom in");
    icon.appendChild(iconElement("plus"));
    icon.style.cssText = "position: fixed; left: 500px; top: 300px; z-index: 999; width: 44px; height: 44px";
    document.body.appendChild(icon);
    icon.dispatchEvent(PE("pointerdown", icon, "touch")); await wait(700);
    check(tipShowing() && $("quickTip").textContent === "Zoom in", "a button with only an icon: its name");
    icon.dispatchEvent(PE("pointerup", icon, "touch")); hideTip();
    // A button whose words already say it all: no bubble
    const plain = document.createElement("button");
    plain.textContent = "Save";
    plain.style.cssText = "position: fixed; left: 600px; top: 300px; z-index: 999; width: 80px; height: 44px";
    document.body.appendChild(plain);
    plain.dispatchEvent(PE("pointerover", plain, "mouse")); await wait(600);
    check(!tipShowing(), "a button that only says its own words: no bubble");
    plain.dispatchEvent(PE("pointerout", plain, "mouse", { relatedTarget: document.body }));
    // Stick Brawl's buttons are held on purpose: no bubble
    const pad = document.createElement("button");
    pad.className = "stickPad"; pad.title = "Left";
    pad.style.cssText = "position: fixed; left: 700px; top: 300px; z-index: 999; width: 60px; height: 60px";
    let padPressed = 0; pad.addEventListener("click", () => padPressed++);
    document.body.appendChild(pad);
    pad.dispatchEvent(PE("pointerdown", pad, "touch")); await wait(700);
    check(!tipShowing(), "Stick Brawl's buttons (held down to move): no bubble");
    pad.dispatchEvent(PE("pointerup", pad, "touch")); pad.click();
    check(padPressed === 1, "…and they still work");
    // On top of an open window
    openAccountDialog(); await wait(200);
    const x = document.querySelector("#accountDialog .dialogX");
    x.dispatchEvent(PE("pointerover", x, "mouse")); await wait(600);
    // (a popover is always drawn on top of open windows; the bubble lets taps through, so we check it's open there)
    check(tipShowing() && $("quickTip").textContent === "Close" && $("quickTip").matches(":popover-open"), "in a window too: the bubble shows (on top of it)");
    x.dispatchEvent(PE("pointerout", x, "mouse", { relatedTarget: document.body }));
    $("accountDialog").close();
    // The drawing tools on the left say their names
    await startFromTemplate(templates[0], { w: 800, h: 600 }); await wait(800);
    const tool = $("eraserTool");
    tool.dispatchEvent(PE("pointerover", tool, "mouse")); await wait(600);
    check(tipShowing() && /Eraser/.test($("quickTip").textContent), "a drawing tool: its name (" + $("quickTip").textContent.slice(0, 40) + ")");
    tool.dispatchEvent(PE("pointerout", tool, "mouse", { relatedTarget: document.body }));
    log("DONE");
  } catch (e) {
    log("ERROR", e.stack);
  }
})();
