// Sunrise World, phase 1: Dashboard → My World, the starter island (made once, saved), the 3D view, renaming, quality, coming back, no 3D
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const budget = () => ({ low: [150, 150000, "phone"], medium: [250, 400000, "tablet"], high: [400, 1000000, "computer"] })[worldQuality()]; // (docs/WORLD-ASSETS.md section 6)
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-world-quality");
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);

    // ----- Dashboard → My World -----
    await openApp("dashboard"); await wait(200);
    check($("worldCard") && $("worldCard").offsetParent !== null && /My World/.test($("worldCard").textContent), "Dashboard: My World");
    $("worldCard").click();
    check(await until(() => currentScreen === "world" && !$("worldApp").hidden && !document.body.classList.contains("navOn")), "it opens World (the whole screen, no menu)");
    check(await until(() => worldNow && (FB.worlds || []).length === 1 && (FB.chunks || []).length === 4), "the first time: a starter world, saved (1 world, 4 pieces: your island; the mainland and the open world round it are worked out from its seed)");
    const objects = FB.chunks.flatMap((c) => c.data.objects);
    check(FB.worlds[0].name === "My island" && FB.chunks.every((c) => c.data.tiles.length === 256) && objects.some((o) => o.a === "sunrise.cottage") && objects.some((o) => o.a === "sunrise.dock") && objects.filter((o) => o.a === "nature.tree").length >= 8, "…with sand, grass, a path, a cottage, a dock and trees");
    check(objects.every((o) => o.x >= 0 && o.x < 16 && o.z >= 0 && o.z < 16), "(each thing kept in its own piece)");

    // ----- The 3D view -----
    check(await until(() => worldShown && worldWalk && $("worldCanvas"), 60000), "the island in 3D");
    const loaded = performance.getEntriesByType("resource").map((r) => r.name);
    check(["engine3d.js", "nature.js", "assets.js", "three.module.js", "three.core.js"].every((f) => loaded.some((u) => u.includes("/" + f + "?v="))) && !loaded.some((u) => /\/(engine3d|three\.core)\.js$/.test(u)), "the 3D files all load with the version (?v=), never an old saved copy");
    check(worldShown.placed.includes("sunrise.cottage") && worldShown.placed.filter((a) => a.startsWith("city.") || a.startsWith("furniture.")).length >= 8, "the cottage and the official things are there (" + worldShown.placed.length + " things)");
    await wait(300);
    const s = worldShown.view.stats();
    check(s.calls > 0 && s.triangles > 1000 && s.calls < budget()[0] && s.triangles < budget()[1], "drawn within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s.calls + " draw calls, " + Math.round(s.triangles / 1000) + "k triangles)");
    check(!$("worldHint").hidden && /drag to look around/i.test($("worldHint").textContent), "a hint: drag to look around, pinch or scroll to zoom");
    check($("worldNote").hidden, "(no message in the way)");

    // ----- Rename -----
    $("worldName").value = "Sunny Island"; $("worldName").dispatchEvent(new Event("change"));
    check(await until(() => FB.worlds[0].name === "Sunny Island"), "rename it: saved");

    // ----- Quality -----
    $("worldMore").click(); await wait(30);
    const item = [...document.querySelectorAll(".popMenu button")].find((b) => /Picture quality/.test(b.textContent));
    check(item && /High/.test(item.textContent), "⋮: Picture quality (High on a computer)");
    item.click(); await wait(50);
    document.querySelector('#worldQualityDialog [data-quality="low"]').click();
    check(await until(() => worldShown && worldWalk && worldShown.view.quality.shadows === false && localStorage.getItem("sunrise-world-quality") === "low", 60000), "Low: shown again, without real shadows (kept on this device)");
    $("worldMore").click(); await wait(30);
    [...document.querySelectorAll(".popMenu button")].find((b) => /Who made the models/.test(b.textContent)).click();
    await wait(200);

    // ----- Back, and again -----
    $("worldBack").click();
    check(await until(() => currentScreen === "home" && homeView === "dashboard"), "back: the Dashboard");
    check(JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}")[FB.worlds[0].id], "(where you were looking, kept for next time)");
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldNow && worldNow.name === "Sunny Island", 60000), "open it again: the same island, its new name");
    check(FB.worlds.length === 1 && FB.chunks.length === 4, "(no second world made)");
    $("worldBack").click(); await wait(200);

    // ----- A device without 3D -----
    const real = worldHas3D;
    worldHas3D = () => false;
    $("worldCard").click();
    check(await until(() => !$("worldNote").hidden && /can't show 3D worlds/.test($("worldNote").textContent)), "no 3D on this device: it says so");
    worldHas3D = real;
    $("worldBack").click(); await wait(100);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
