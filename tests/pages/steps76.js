// Sunrise World: the Nature preview (docs/SUNRISE_NATURE_ART.md section 17, WORLD-PLAN.md section 60): a place of its own, laid out by hand (a lane, a woodland trail, a stream under a bridge, a pond, the cottage, rocks, trees), the storybook look, a speed readout; Build works there but nothing is saved; the water shows its depth and you can wade into the shallows; the brush (sizes, a soft edge)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-world-quality");
    localStorage.removeItem("sunrise-world-distance");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("pia", "pia@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldShown.settled(), 90000), "World opens: your own land");
    // ----- Off to the preview, from ⋮ -----
    $("worldMore").click();
    await until(() => document.querySelectorAll(".popMenu button").length);
    const item = [...document.querySelectorAll(".popMenu button")].find((b) => /Nature preview/.test(b.textContent));
    check(Boolean(item), "⋮ has Nature preview");
    item.click();
    check(await until(() => worldNow && worldNow.bench && worldShown && worldShown.land.bench && worldWalk && worldShown.settled(), 90000), "…it opens: a place of its own");
    const shown = worldShown;
    const land = shown.land;
    check(/nothing here is saved/.test($("worldWhose").textContent) && !$("worldBuildButton").hidden, "…it says nothing there is saved; Build is there (" + $("worldWhose").textContent + ")");
    check(shown.view.look.theme === "storybook", "…the storybook look");
    check(await until(() => !$("worldStats").hidden && /frames a second/.test($("worldStats").textContent), 4000), "…and the speed readout (" + $("worldStats").textContent + ")");
    // ----- What's in it -----
    const all = [];
    let paths = 0;
    let water = 0;
    for (let cx = -4; cx < 4; cx++)
      for (let cz = -4; cz < 4; cz++) {
        const d = land.chunk(cx, cz).data;
        all.push(...d.objects);
        for (const t of d.tiles) (t === "p" ? paths++ : t === "." ? water++ : 0);
      }
    const count = (a) => all.filter((o) => o.a === a).length;
    check(paths > 250 && water > 250, "a lane, a trail and the cottage's path; a stream and a pond (" + paths + " path tiles, " + water + " water)");
    check(count("sunrise.cottage") === 1 && count("kit.fence_stone") >= 3 && count("nature.reeds") > 5, "the cottage, the bridge's railings, reeds round the pond");
    check(count("nature.tree") > 60 && count("nature.rock") > 30, "trees in groups and rock formations (" + count("nature.tree") + " trees, " + count("nature.rock") + " rocks)");
    // ----- The water: its depth; wade into the shallows -----
    const [px, pz] = shown.toScene(38, 44);
    check(shown.groundAt(px, pz) === null && shown.wadeAt(px, pz) === null, "the pond's middle: too deep to wade");
    let shallow = null;
    for (let d = 10; d < 20 && !shallow; d += 0.5) {
      const [sx, sz] = shown.toScene(38 + d, 44);
      if (shown.groundAt(sx, sz) === null && shown.wadeAt(sx, sz) !== null) shallow = [sx, sz];
    }
    check(Boolean(shallow), "…its edge: shallow, you can wade in");
    // ----- Build: the brush; nothing saved -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.tool("paint");
    check(!$("worldBrushPart").hidden && document.querySelectorAll("#worldBrushPart [data-brush]").length === 3, "Paint: a brush, small, medium and big; light or full");
    document.querySelector('#worldBrushPart [data-brush="5"]').click();
    worldBuilder.paint("s");
    check(worldBuilder.state().brush === 5 && worldBuilder.state().paint === "s", "…big brush, sand");
    const [cx0, cz0] = [-40.5, 30.5];
    worldBuilder.brushAt(cx0, cz0);
    let sand = 0;
    for (let i = -3; i <= 2; i++) for (let j = -3; j <= 2; j++) if (shown.tileAt(Math.floor(cx0) + i, Math.floor(cz0) + j).kind === "s") sand++;
    check(shown.tileAt(Math.floor(cx0), Math.floor(cz0)).kind === "s" && sand >= 9 && sand < 30, "…one dab: the middle painted, a soft uneven edge (" + sand + " of 36 tiles)");
    worldSaveSoon();
    check(await until(() => /Not saved/.test($("worldSaved").textContent), 6000) && !FB.chunks.some((c) => c.world === "bench"), "…and nothing is saved (" + $("worldSaved").textContent + ")");
    worldBuilder.tool("things");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    // ----- Back -----
    $("worldMore").click();
    await until(() => document.querySelectorAll(".popMenu button").length);
    [...document.querySelectorAll(".popMenu button")].find((b) => /Back to my island/.test(b.textContent)).click();
    check(await until(() => worldNow && !worldNow.bench && worldShown && worldShown.land && worldShown.land.personal, 90000) && $("worldStats").hidden, "Back to my island: your own land again, no readout");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
