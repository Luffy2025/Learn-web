// Sunrise World: the garden on a phone held upright (390 × 844; docs/design/CORE_GARDEN_PRD.md R12, R12b): the garden's
// hotbar and its button on the screen, 44 px and more, with words; holding a seed and planting in the free bed; the basket fits
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const G = () => worldGame.ask("garden").state;
const onScreen = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.freeBed = true; // (the free garden bed: given here)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && G() && G().drawn, 90000), "World opens with a garden (" + innerWidth + " × " + innerHeight + ")");
    check(await until(() => document.querySelector("#worldHotbar.garden .worldSlot")), "the garden's hotbar");
    const slots = [...document.querySelectorAll("#worldHotbar .worldSlot")];
    const bar = document.getElementById("worldHotbar").getBoundingClientRect();
    check(bar.left >= 0 && bar.right <= innerWidth + 0.5 && bar.bottom <= innerHeight + 0.5, "…on the screen");
    check(slots.length >= 4 && slots.every((s) => s.getBoundingClientRect().width >= 44 && s.getAttribute("aria-label")), slots.length + " slots, 44 px or more, each with words for screen readers");
    // (holding seeds: the garden button by the stick, on the screen, with its word)
    // (by the free garden bed)
    check(await until(() => worldShown.entries.some((e) => e.a === "garden.bed_raised"), 20000), "your free garden bed");
    const f = worldShown.footOf(worldShown.entries.find((e) => e.a === "garden.bed_raised"));
    worldWalk.goTo(f.x - 0.5 * f.hx, f.z + f.hz + 0.55, Math.PI);
    await wait(200);
    document.querySelector('#worldHotbar [data-item="seed.veg.carrot"]').click();
    const b = document.getElementById("worldGarden");
    check(await until(() => !b.hidden && onScreen(b) && /Plant/.test(b.textContent)), "holding carrot seeds: \"Plant\" by the stick, on the screen, 44 px");
    check(parseFloat(getComputedStyle(b.querySelector("span:last-child")).fontSize) >= 13, "…its word 13 px or bigger");
    b.click();
    check(await until(() => G().plants.length === 1), "Plant: it's in");
    document.querySelector('#worldHotbar [data-item="tool.basket"]').click();
    const d = () => document.getElementById("worldGardenBasket");
    check(await until(() => d() && onScreen(d())), "the basket opens, on the screen");
    const buttons = [...d().querySelectorAll("button")];
    const smallOnes = buttons.filter((x) => x.getBoundingClientRect().height < 44);
    check(buttons.length >= 2 && !smallOnes.length, "…its buttons 44 px or more" + (smallOnes.length ? " (not: " + smallOnes.map((x) => x.textContent + " " + Math.round(x.getBoundingClientRect().height)).join(", ") + ")" : ""));
    d().querySelector(".primary").click();
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
