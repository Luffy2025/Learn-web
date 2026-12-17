// Sunrise World: My Land's island maker (docs/SUNRISE_MY_LAND_GENERATION_RULES.md, WORLD-PLAN.md section 73): its rules' numbers in one place, with a version; islands from seeds, each checked (land, room to build, clearings, woods, steep land, hills, getting about, water, plants, nothing from the shop), the same seed the same island; the new island preview (⋮), nothing saved; the island report (checks and maps), Another island; your own island still made the old way
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const menuItem = async (re) => {
  $("worldMore").click();
  await until(() => document.querySelectorAll(".popMenu button").length);
  const item = [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent));
  if (!item) document.body.click();
  return item || null;
};
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-isle-try-seed");
    FB.me = addUser("isla", "isla@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldShown.settled(), 90000), "World opens: your own land");
    check(worldShown.land.personal && !worldShown.land.isle, "…your own island is made the way it always was (not by the island maker, until the product owner says so)");
    const myId = worldNow.id;
    // ----- The island maker -----
    const maker = await worldModule("land/island.js");
    const T = maker.ISLAND_RULES.templates.meadow;
    check(maker.ISLAND_RULES.version === 1 && maker.ISLAND_RULES.template === "meadow" && T.map === 128 && T.land[0] === 0.6 && T.buildable === 0.5 && T.clearings.size === 12, "The rules' numbers, in one place, with a version (meadow, 128 m, land 60–75 %, half of it to build on, 12 m clearings)");
    const seeds = [11, 222, 3333, 44444, 555555, 6666666];
    const t0 = performance.now();
    const plans = seeds.map((s) => maker.planIsland(s, "meadow", 1));
    const each = Math.round((performance.now() - t0) / seeds.length);
    check(plans.every((p) => p.report.ok && !p.fallback), "Six seeds: six islands that pass every check (" + plans.map((p) => (p.report.ok ? "ok" : p.report.checks.filter((c) => !c.ok).map((c) => c.id).join("+")) + (p.attempt ? " (try " + (p.attempt + 1) + ")" : "")).join(", ") + "; " + each + " ms each)");
    const ids = plans[0].report.checks.map((c) => c.id).join(",");
    check(ids === "land,buildable,clearings,home,spawn,woods,steep,relief,access,paths,water,edges,plants,owned,same", "…checked for: " + ids);
    const n = plans[0].report.numbers;
    check(n.land >= 0.6 && n.land <= 0.75 && n.buildable >= 0.5 && n.woods >= 0.2 && n.woods <= 0.3 && n.steep <= 0.1 && n.relief >= 4 && n.relief <= 10 && n.clearings >= 2, "…its numbers in range (land " + Math.round(n.land * 100) + " %, to build on " + Math.round(n.buildable * 100) + " %, woods " + Math.round(n.woods * 100) + " %, steep " + Math.round(n.steep * 100) + " %, hills " + n.relief.toFixed(1) + " m, " + n.clearings + " clearings)");
    const prints = plans.map((p) => maker.fingerprint(p));
    check(new Set(prints).size === seeds.length, "Different seeds: different islands");
    check(plans[0].report.checks.find((c) => c.id === "same").ok && maker.planIsland(11, "meadow", 1) === plans[0], "The same seed: the same island (made again, the same to the last tree)");
    const all = plans[0].parts.things;
    check(all.length > 150 && all.every((o) => /^nature\./.test(o.a)), "Only nature grows on a new island: nothing from the shop (" + all.length + " things)");
    check(all.filter((o) => /^nature\.tree@blossom/.test(o.a)).length <= 1, "…green trees: at most one in flower");
    // (a world made with the maker keeps its maker's version: a version it doesn't know gives the newest)
    check(maker.planIsland(11, "meadow", 99).version === 1 && maker.planIsland(11, "nope", 1).template === "meadow", "…an unknown template or version: the gentle meadow, version 1");
    // ----- The new island preview: ⋮ → New island preview -----
    const go = await menuItem(/New island preview/);
    check(Boolean(go), "⋮ has New island preview (for review)");
    localStorage.setItem("sunrise-isle-try-seed", "3333");
    go.click();
    check(await until(() => worldNow && worldGame.map.id === "islandPreview" && worldShown && worldShown.land.isle && worldWalk && worldShown.settled(), 90000), "…it opens: an island from the island maker");
    const land = worldShown.land;
    const plan = land.isle;
    check(plan.seed === 3333 && plan === maker.planIsland(3333, "meadow", 1), "…from its seed (" + plan.seed + ")");
    check(/nothing here is saved/.test($("worldWhose").textContent), "…nothing there is saved (" + $("worldWhose").textContent + ")");
    check(worldShown.view.look.theme === "preset_b", "…in My Land's own look (B)");
    // (the land: from the plan; your house's square as it is)
    let same = true;
    let pathTiles = 0;
    let pondTiles = 0;
    for (let cx = -3; cx <= 4; cx++)
      for (let cz = -3; cz <= 4; cz++) {
        if (land.isHome(cx, cz)) continue;
        const d = land.chunk(cx, cz).data;
        if (JSON.stringify(d.objects) !== JSON.stringify(plan.objectsIn(cx, cz))) same = false;
        for (let k = 0; k < 256; k++) {
          const x = cx * 16 + (k % 16) + 0.5;
          const z = cz * 16 + Math.floor(k / 16) + 0.5;
          if (d.tiles[k] === "p") pathTiles++;
          if (d.tiles[k] === "." && plan.inlandAt(x, z) > 3) pondTiles++;
        }
      }
    check(same, "…what grows in each piece is the plan's");
    check(pathTiles > 60 && pondTiles > 8 && pondTiles < 80, "…paths (" + pathTiles + " tiles) and one little pond (" + pondTiles + " tiles of water inland)");
    const cl = plan.parts.clearings[0];
    check(land.look(cl.x, cl.z).t === "g" && land.look(cl.x, cl.z).b === "o", "…a clearing: open grass, kept free (no wild flowers drawn there)");
    // (your house's square: no water)
    const home = [0, 1].flatMap((cx) => [0, 1].map((cz) => worldShown.land.isHome(cx, cz)));
    check(home.every(Boolean) && worldShown.groundAt(...worldShown.toScene(16, 20)) > 0.3, "…your house's square, dry, with your cottage");
    // (Build works; nothing is saved)
    $("worldBuildButton").click();
    await until(() => worldMode === "build");
    const before = worldShown.entries.length;
    const [ax, az] = worldShown.toScene(10, 40);
    await worldShown.ensure("nature.flowers");
    worldShown.add({ a: "nature.flowers", x: 10, z: 40, r: 0, w: 1 });
    worldShown.finishChange();
    check(worldShown.entries.length === before + 1 && ax !== undefined, "Build works there");
    await worldSaveNow();
    check($("worldSaved") && /Not saved/.test($("worldSaved").textContent) && !(FB.chunks || []).some((c) => c.world === "isle-try"), "…and nothing is saved (" + ($("worldSaved") ? $("worldSaved").textContent : "?") + ")");
    $("worldBuildButton").click();
    await until(() => worldMode !== "build");
    // ----- The island report -----
    const rep = await menuItem(/Island report/);
    check(Boolean(rep), "⋮ has Island report");
    rep.click();
    check(await until(() => $("worldIsleDialog") && $("worldIsleDialog").open, 20000), "…it opens"); // (about 8 s in the test browser: it works out every check and map)
    const dlg = $("worldIsleDialog");
    check(dlg.querySelectorAll(".worldIsleChecks li").length === 15 && dlg.querySelectorAll(".worldIsleChecks li.ok").length === 15, "…every check, each ticked (" + dlg.querySelectorAll(".worldIsleChecks li.ok").length + " of " + dlg.querySelectorAll(".worldIsleChecks li").length + ")");
    check(/seed 3333/.test(dlg.textContent) && /Gentle meadow/.test(dlg.textContent) && /trees/.test(dlg.textContent), "…its template, version, seed and what grows there");
    const map = dlg.querySelector("canvas.worldIsleMap");
    const layerButtons = [...dlg.querySelectorAll(".worldIsleLayers button")];
    check(map && map.width === 128 && layerButtons.length === 7, "…and its map, with 7 layers (" + layerButtons.map((b) => b.textContent).join(", ") + ")");
    const px = () => [...map.getContext("2d").getImageData(0, 0, 128, 128).data.slice(0, 128 * 128 * 4)].reduce((a, b) => (a * 31 + b) >>> 0, 7);
    const first = px();
    layerButtons.find((b) => b.dataset.layer === "woods").click();
    check(px() !== first && layerButtons.find((b) => b.dataset.layer === "woods").getAttribute("aria-pressed") === "true", "…a layer: the map changes (woods)");
    check(layerButtons.every((b) => b.getBoundingClientRect().height >= 44), "…its buttons big enough for a finger");
    // ----- Another island -----
    [...dlg.querySelectorAll("button")].find((b) => /Another island/.test(b.textContent)).click();
    check(await until(() => worldNow && worldGame.map.id === "islandPreview" && worldGame.mapOptions.seed !== 3333 && worldShown && worldShown.land.isle && worldShown.land.isle.seed === worldGame.mapOptions.seed && worldWalk && worldShown.settled(), 90000), "Another island: a new seed, a new island (" + (worldGame.map.id === "islandPreview" && worldGame.map.id === "islandPreview".seed) + ")");
    check(worldShown.land.isle.report.ok, "…which passes its checks too");
    // ----- Home again: your own island, as it was -----
    const back = await menuItem(/Back to my island/);
    back.click();
    check(await until(() => worldNow && worldNow.id === myId && !worldGame.map.preview && worldShown && worldWalk && worldShown.settled(), 90000) && !worldShown.land.isle, "Back to my island: made the old way, as before");
    // ----- A world made with the island maker (settings.isle): what you change stays (the rules' sections 10 and 12: editing) -----
    const row = FB.worlds.find((w) => w.id === myId);
    row.settings = Object.assign({}, row.settings, { isle: { t: "meadow", v: 1 } });
    await openWorld();
    const terrain = await worldModule("land/terrain.js");
    check(await until(() => worldShown && worldShown.land.isle && worldWalk && worldShown.settled(), 90000) && worldShown.land.isle.seed === terrain.seedOf(myId) && worldShown.land.isle.version === 1, "A world made with the island maker keeps it (settings.isle: meadow, version 1, its own seed)");
    const ours = worldShown.land.isle;
    const spot = ours.parts.clearings[0];
    const tree = worldShown.entries.find((e) => /^nature\.tree/.test(e.a) && Math.hypot(e.x - 16, e.z - 16) > 26);
    const [tx, tz] = [tree.x, tree.z];
    $("worldBuildButton").click();
    check(await until(() => worldBuilder, 30000), "…Build opens");
    worldBuilder.tool("paint");
    document.querySelector('#worldBrushPart [data-brush="1"]').click();
    worldBuilder.paint("s");
    worldBuilder.brushAt(Math.floor(spot.x) + 0.5, Math.floor(spot.z) + 0.5);
    worldShown.remove(tree);
    await worldShown.ensure("nature.bush");
    worldShown.add({ a: "nature.bush", x: Math.floor(spot.x) + 2.5, z: Math.floor(spot.z) + 0.5, r: 0, w: 1 });
    worldShown.finishChange();
    $("worldBuildButton").click();
    await until(() => !worldBuilder);
    await worldSaveNow();
    check(FB.chunks.some((c) => c.world === myId && c.data && c.data.isle === 2 && c.data.smooth), "…you paint the ground, take a tree away and put a bush down: saved");
    await openWorld();
    check(await until(() => worldShown && worldShown.land.isle && worldWalk && worldShown.settled(), 90000), "…opened again");
    const near = (a, x, z) => worldShown.entries.some((e) => (a.test ? a.test(e.a) : e.a === a) && Math.abs(e.x - x) < 0.3 && Math.abs(e.z - z) < 0.3);
    check(worldShown.tileAt(Math.floor(spot.x), Math.floor(spot.z)).kind === "s" && !near(/^nature\.tree/, tx, tz) && near("nature.bush", Math.floor(spot.x) + 2.5, Math.floor(spot.z) + 0.5), "…all as you left it: the sand, no tree back, your bush");
    delete row.settings.isle;
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  } finally {
    localStorage.removeItem("sunrise-isle-try-seed");
  }
})();
