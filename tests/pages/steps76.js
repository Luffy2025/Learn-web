// Sunrise World: the Nature preview (docs/SUNRISE_NATURE_ART.md section 17, WORLD-PLAN.md section 60): a place of its own, laid out by hand (a lane, a woodland trail, a stream under a bridge, a pond, the cottage, rocks, trees), the storybook look, a speed readout; Build works there but nothing is saved; the water shows its depth and you can wade into the shallows; the brush (sizes, a soft edge)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "high"); // (High: its full set of models, which the name check below expects)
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
    check(await until(() => worldNow && worldGame.map.preview && worldShown && worldShown.land.bench && worldWalk && worldShown.settled(), 90000), "…it opens: a place of its own");
    const shown = worldShown;
    const land = shown.land;
    check(/nothing here is saved/.test($("worldWhose").textContent) && !$("worldBuildButton").hidden, "…it says nothing there is saved; Build is there (" + $("worldWhose").textContent + ")");
    check(shown.view.look.theme === "preset_b", "…in My Land's own look (B, warm storybook sunlight)");
    check(await until(() => !$("worldStats").hidden && / fps · worst \d+ ms/.test($("worldStats").textContent), 20000), "…and the speed readout (" + $("worldStats").textContent + ")");
    // ----- The benchmark garden (My Land redesign Part 1 stage 7): ordinary things round the cottage, paved paths -----
    const gardenIds = [];
    for (let cx = -1; cx <= 1; cx++) for (let cz = 1; cz <= 3; cz++) for (const o of land.chunk(cx, cz).data.objects || []) gardenIds.push(o.a);
    const has = (a) => gardenIds.includes(a);
    check(has("kit.fountain") && has("kit.arch_roses") && has("garden.pergola") && has("garden.table") && gardenIds.filter((a) => a === "garden.chair").length === 6 && has("garden.bench") && has("garden.rose_trellis") && has("garden.planter") && gardenIds.filter((a) => a === "garden.stone_wall").length >= 4 && gardenIds.some((a) => /^nature\.border@/.test(a)), "The benchmark garden: fountain, rose arch, pergola with a table and six chairs, benches, climbing roses, pots, terrace walls, flower beds (" + gardenIds.length + " things)");
    check(typeof land.paved === "function" && land.paved(6, 27) && !land.paved(-40, -40), "…its courtyard is paved; the rest of the land isn't");
    // (stage 8: warm light in the cottage's windows at night, their own look by day)
    const glassOf = () => { let g = null; shown.view.scene.traverse((o) => { if (o.isMesh && o.material && o.material.name === "window_glass") g = o.material; }); return g; };
    check(await until(() => glassOf(), 20000), "(the cottage's windows)");
    const ownGlow = glassOf().emissiveIntensity;
    shown.setLook({ time: "night" });
    const nightGlow = glassOf() ? glassOf().emissiveIntensity : 0;
    shown.setLook({ time: "day" });
    const dayGlow = glassOf() ? glassOf().emissiveIntensity : 0;
    await worldApplyLook(); // (the preview's own look again)
    check(nightGlow > 1 && dayGlow === ownGlow && glassOf().emissive.getHex() !== 0xffb35c, "…lamplight in the windows at night, their own look by day (" + nightGlow + " / " + dayGlow + ")");
    let pavedMeshes = 0;
    shown.view.scene.traverse((o) => o.isMesh && o.name === "paving" && pavedMeshes++);
    check(pavedMeshes > 0, "…and the paving stones are drawn (" + pavedMeshes + " pieces)");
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
    check(await until(() => worldBuilder, 30000), "Build opens");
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
    check(await until(() => worldNow && !worldGame.map.preview && worldShown && worldShown.land && worldShown.land.personal, 90000) && $("worldStats").hidden, "Back to my island: your own land again, no readout");
    // ----- Each model on its own: Build's names match the models loaded (a tree you pick is that tree) -----
    const nature = await worldModule("render/nature.js");
    const treeNames = nature.modelNamesOf("tree");
    const missingTrees = nature.natureVariants.tree.map(([n]) => n).filter((n) => !treeNames.includes(n));
    check(treeNames.length > 4 && missingTrees.length === 0, "Build's trees are the models loaded, by name (" + (missingTrees.join(", ") || treeNames.length + " trees") + ")");
    check(nature.modelNamesOf("grass").includes("meadow_tuft_tall"), "…and the long grass by rocks and trees is there by name (" + nature.modelNamesOf("grass").join(", ") + ")");
    // ----- Flower beds (Part 1 stage 5): six garden plants, three beds of them in layers on soft soil -----
    const plantNames = nature.modelNamesOf("plant");
    const missingPlants = nature.natureVariants.plant.map(([n]) => n).filter((n) => !plantNames.includes(n));
    check(plantNames.length === 6 && missingPlants.length === 0, "Build's garden plants are the models loaded, by name (" + (missingPlants.join(", ") || plantNames.join(", ")) + ")");
    const viewModule = await worldModule("render/view.js");
    const beds = viewModule.madeItems.filter((i) => /^nature\.border@/.test(i.id)).map((i) => i.id);
    check(beds.length === 3, "…three flower beds to put down (" + beds.join(", ") + ")");
    await worldShown.ensure("nature.border@cottage");
    const bed = worldShown.preview("nature.border@cottage");
    let bedPlants = 0;
    let bedSoil = false;
    const bedKinds = new Set();
    bed.traverse(function (o) {
      if (!o.isInstancedMesh) return;
      if (o.material.alphaMap) bedSoil = true;
      else {
        bedPlants = Math.max(bedPlants, o.count);
        if (/petals_/.test(o.material.name || "")) bedKinds.add(o.material.name);
      }
    });
    // ----- The pond (Part 1 stage 6): lily pads and a waterfall, and your island's pond has them -----
    check(nature.modelNamesOf("lily").join() === "lilies,lilies_flowering" && nature.modelNamesOf("waterfall").length === 1, "Lily pads, water lilies and a waterfall are loaded (" + nature.modelNamesOf("lily").join(", ") + ")");
    let pondThings = [];
    for (let cx = -3; cx <= 4; cx++) for (let cz = -3; cz <= 4; cz++) pondThings = pondThings.concat((worldShown.land.chunk(cx, cz).data.objects || []).filter((o) => /^nature\.(waterfall|lily)/.test(o.a)).map((o) => o.a));
    check(pondThings.filter((a) => a === "nature.waterfall").length === 1 && pondThings.filter((a) => a === "nature.lily").length >= 3, "…your island's pond has its waterfall and lily pads (" + pondThings.length + " things)");
    check(bedSoil && bedKinds.size >= 3 && bedPlants > 0, "…a cottage bed: soft soil under it, and at least three kinds of flower (" + [...bedKinds].join(", ") + ")");
    // ----- My Land's colour and light presets (docs/design/MY_LAND_PART2_PRD.md) -----
    const pickPreset = async function (value) {
      $("worldMore").click();
      await until(() => document.querySelectorAll(".popMenu button").length);
      [...document.querySelectorAll(".popMenu button")].find((b) => /Colour and light/.test(b.textContent)).click();
      await until(() => $("worldPresetDialog"));
      $("worldPresetDialog").querySelector('[data-preset="' + value + '"]').click();
    };
    check(await until(() => worldShown && worldShown.settled(), 30000), "(your land, settled)");
    await pickPreset("a");
    check(await until(() => worldShown && worldShown.view.look.theme === "preset_a" && worldWalk, 60000) && worldShown.view.renderer.toneMapping === worldShown.view.THREE.NeutralToneMapping, "Colour and light: A, soft natural daylight (its colours, its tone mapping)");
    check(localStorage.getItem("sunrise-world-preset") === "a" && worldNow.settings.theme !== "preset_a", "…kept on this device; the world's own settings unchanged");
    await pickPreset("classic");
    check(await until(() => worldShown && worldShown.view.look.theme === "meadow" && worldWalk, 60000) && worldShown.view.renderer.toneMapping === worldShown.view.THREE.ACESFilmicToneMapping && localStorage.getItem("sunrise-world-preset") === "classic", "…Classic, as it was");
    let roof = null;
    worldShown.view.scene.traverse((o) => { if (o.isMesh && o.material && o.material.name === "roof_tiles") roof = o.material; });
    check(roof && roof.color.r === 1 && roof.color.g === 1 && roof.color.b === 1, "…the cottage in its own colours again (the roof not tinted" + (roof ? ": " + roof.color.getHexString() : ": no roof found") + ")");
    await pickPreset("b");
    check(await until(() => worldShown && worldShown.view.look.theme === "preset_b" && worldWalk, 60000) && !localStorage.getItem("sunrise-world-preset"), "…and B, warm storybook sunlight: My Land's own look again");
    $("worldBack").click(); await wait(200);
    localStorage.removeItem("sunrise-world-quality"); // (back to the device's own, for the pages after this one)
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  } finally {
    localStorage.removeItem("sunrise-world-quality"); // (back to the device's own, however it ended)
  }
})();
