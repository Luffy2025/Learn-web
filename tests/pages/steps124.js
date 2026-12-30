// The farm's rework, stage 1 (docs/design/GARDEN_FARM_REWORK_PRD.md R1, R2, R4): the farm on a small phone on its side
// (568 × 320): the rail of places (each reachable: the rail scrolls itself, never the window), the field at the window's
// full height, its tools and words beside it (the column may scroll on a screen this short; the field and rail stay), nothing
// wider than the window. The test browser leaves 227 px of height at this size: the field's plots come out about 21 px
// across (UI.md's 24 px circle reached at 667 px wide, steps85); stage 2 crops the field picture's grass, which raises it
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    const fay = addUser("fay", "fay@drawlab.invalid", "password1");
    FB.me = fay;
    await Server.farmGet();
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    document.getElementById("farmCard").click();
    check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000), "the farm opens (" + innerWidth + " × " + innerHeight + ")");
    await wait(500);
    const w = farmWin();
    const box = (e) => e.getBoundingClientRect();
    check(w.scrollWidth <= w.clientWidth + 1, "nothing wider than the window (" + w.scrollWidth + " in " + w.clientWidth + ")");
    const plot = box(w.querySelector('.farmPlot[data-plot="0"]'));
    const a = plot.width / 2;
    const b = plot.height / 2;
    const circle = (2 * a * b) / Math.hypot(a, b);
    const fieldBox = box(w.querySelector(".farmSlant"));
    check(circle >= 20 && fieldBox.top >= box(w).top - 1 && fieldBox.bottom <= box(w).bottom + 1, "the field whole on the screen at its height, each plot with a " + circle.toFixed(1) + " px circle inside (the field " + Math.round(fieldBox.width) + " × " + Math.round(fieldBox.height) + " px)");
    const nav = w.querySelector(".farmNav");
    check(getComputedStyle(nav).flexDirection === "column" && box(nav).left < box(w.querySelector(".farmSlant")).left, "the places in a rail on the left");
    const places = [...nav.querySelectorAll(".farmPlace")].filter((p) => p.offsetParent !== null);
    const reach = places.filter((p) => { p.scrollIntoView({ block: "nearest" }); const r = box(p); return r.top >= box(w).top - 1 && r.bottom <= box(w).bottom + 1 && r.height >= 44; });
    check(places.length >= 6 && reach.length === places.length, "each of the " + places.length + " places reachable in the rail, 44 px (" + reach.length + " reached)");
    w.querySelector(".farmTools").scrollIntoView({ block: "nearest" });
    await wait(200);
    const tools = box(w.querySelector(".farmTools"));
    const field2 = box(w.querySelector(".farmSlant"));
    check(tools.left > field2.right - 1 && tools.bottom <= box(w).bottom + 1 && field2.top >= box(w).top - 1, "the tools beside the field, reached (the column scrolled if it must, the field staying in view)");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
