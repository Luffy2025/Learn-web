// Sunrise World: the garden on a phone held sideways (844 × 390; docs/design/CORE_GARDEN_PRD.md R12, R12b): first as if
// update 37 weren't on the server (the hotbar and buttons as they were), then the garden's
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
    FB.coinsBroken = true; // (coins failing to load, as on the product owner's computer: seeds must still be bought)
    FB.freeBed = true; // (the free garden bed: given here)
    FB.gardenOff = true; // (update 37 not run yet)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens (" + innerWidth + " × " + innerHeight + ")");
    await wait(3000);
    check(!G() && !document.querySelector("#worldHotbar.garden") && document.getElementById("worldGarden").hidden, "update 37 not on the server: no garden, the hotbar and buttons as they were");
    FB.gardenOff = false;
    $("worldBack").click();
    await until(() => !worldShown || document.getElementById("worldApp").hidden, 20000);
    await wait(500);
    $("worldCard").click();
    check(await until(() => worldShown && G() && G().drawn, 90000), "…once it is (World opened again): the garden");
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
    check(/Coins couldn't load/.test(document.body.textContent) || !worldGame.coinData, "coins failing to load: no Shop button, and said why");
    FB.ledger = [{ user: FB.me.id, amount: 20, reason: "test", at: new Date().toISOString() }];
    d().querySelector('[data-shop="seeds"]').click();
    check(await until(() => document.querySelector("#worldSeedShop .worldSeedCard")), "…\"Shop for seeds\" still opens the seeds on their own");
    document.querySelector('#worldSeedShop [data-seed="veg.radish"] [data-buy="1"]').click();
    check(await until(() => G().basket["seed.veg.radish"] === 1), "…and buying one works");
    document.querySelector("#worldSeedShop .primary").click();
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
