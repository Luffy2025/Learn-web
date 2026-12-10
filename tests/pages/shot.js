// Not a test: sets Sunrise up for the install screenshots (tests\screenshots.ps1).
// A pretend user (no real account), the tours off.
//   q_shot_wide.html    the Home page on a computer
//   q_shot_narrow.html  a drawing in the editor on a phone
// (Told apart by the page's name: Sunrise rewrites the ?… part as it starts)
const shotWait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  try {
    window.sunriseNoTour = true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn();
    await shotWait(300);
    const shot = /narrow/.test(location.pathname) ? "narrow" : "wide";
    await openApp("draw");
    await shotWait(300);
    if (shot === "narrow") {
      await startFromTemplate(templates[0], { w: 600, h: 800 });
      await shotWait(1200); // (opening finishes a little after)
      // A simple picture, drawn with the brush like a person would: a sun
      // over a green hill, with a tree. (Filled in with rings and lines)
      const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
      const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
      const stroke = (points) => {
        stage.dispatchEvent(PE("pointerdown", ...at(...points[0])));
        for (const p of points.slice(1)) stage.dispatchEvent(PE("pointermove", ...at(...p)));
        stage.dispatchEvent(PE("pointerup", ...at(...points[points.length - 1])));
      };
      const ring = (cx, cy, r) => stroke(Array.from({ length: 33 }, (_, i) => [cx + r * Math.cos((i / 32) * Math.PI * 2), cy + r * Math.sin((i / 32) * Math.PI * 2)]));
      const disc = (cx, cy, r) => { for (let rr = r; rr > 0; rr -= 28) ring(cx, cy, rr); stroke([[cx - 1, cy], [cx + 1, cy]]); };
      setTool("brush");
      setBrushSize(40);
      setColour("#ffc94d"); disc(440, 170, 90);
      setColour("#8fd0a8");
      for (let y = 600; y <= 800; y += 26) { const half = Math.sqrt(Math.max(0, 1 - ((800 - y) / 230) ** 2)) * 420; stroke([[300 - half, y], [300 + half, y]]); }
      setColour("#8a6a4a"); stroke([[150, 470], [150, 640]]);
      setColour("#4fa57a"); disc(150, 410, 85);
      setColour("#26273d");
      document.getElementById("drawingTitle").value = "Sunny hill";
      zoomToFit();
      await shotWait(400);
    }
    await shotWait(500);
  } catch (e) {
    console.error(e);
  }
  document.title = "DONE";
})();
