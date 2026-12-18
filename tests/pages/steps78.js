// Sunrise World: the Explore world, stages 1 to 5, laid out from the product owner's Sunrise World Map (docs/design/EXPLORE_WORLD_PRD.md): 4096 × 3072 m; the Town Plaza in the middle, the 13 regions, every building's spot kept at its size, rivers with bridges, the farm's fields, the village, the garden, the harbour, Luminous Isle and the volcano islet; every check passes; the same every time; ⋮ → New Explore world preview (look only, nothing saved); the report (checks, maps), and Explore goes there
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
    FB.me = addUser("exa", "exa@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldShown.settled(), 90000), "World opens: your own land");
    // ----- The layout -----
    const explore = await worldModule("land/explore.js");
    const t0 = performance.now();
    const w = explore.makeExplore();
    const made = Math.round(performance.now() - t0);
    const U = (u, v) => [16 + u * 2048, 16 + v * 1536];
    const kindAt = (p) => w.kindAt(p[0], p[1], w.heightAt(p[0], p[1]), 0);
    check(explore.EXPLORE.width === 4096 && explore.EXPLORE.depth === 3072 && w.bounds.join() === "-127,-95,129,97", "4096 × 3072 m, north up, the plaza's fountain in the middle (" + w.bounds.join(", ") + "; made in " + made + " ms)");
    check(kindAt([16, 16]) === "k" && kindAt([16, 40]) === "k" && Math.abs(w.heightAt(16, 60) - 3) < 0.01 && w.townHouses >= 40, "the Town Plaza: its stone plaza, level, " + w.townHouses + " houses and shops round it");
    const spot = (id) => w.spots.find((p) => p.id === id);
    check(["clock", "castle", "watchtower", "frozenFalls", "event", "treehouse", "lakeGazebo", "green", "gardenGazebo", "barn", "windmill", "lighthouse", "isleArch"].every(spot) && w.spots.filter((p) => /^stall/.test(p.id)).length === 8, "every building's spot kept (" + w.spots.length + "): the clock tower and 8 market stalls, the castle, the watchtower, the waterfalls, Event Island, the tree house, the gazebos, the barn, the windmill, the lighthouse, the isle's arch");
    check(w.regions.length === 13 && w.regions.map((r) => r.name).join() === "Town Plaza,Castle Kingdom,Mountain Region,Snowy Peaks,Event Island,Forest,River & Lake,Residential Village,Flower Garden,Farm Fields,Beach & Harbor,Luminous Isle,Volcano islet", "the 13 regions of the picture");
    let top = 0;
    let snow = false;
    for (let u = 0.4; u < 0.95; u += 0.02) {
      for (let v = -0.95; v < -0.45; v += 0.02) {
        const [x, z] = U(u, v);
        const h = w.heightAt(x, z);
        if (h > top) top = h;
        if (w.kindAt(x, z, h, 0) === "w") snow = true;
      }
    }
    check(top > 120 && snow, "the Snowy Peaks in the north-east: " + Math.round(top) + " m, with snow");
    const castle = spot("castle");
    check(Math.abs(w.heightAt(castle.x, castle.z) - w.heightAt(castle.x + 40, castle.z)) < 0.3 && w.heightAt(castle.x, castle.z) > 35, "Castle Kingdom: a high plateau in the north, level where the castle goes (" + w.heightAt(castle.x, castle.z).toFixed(1) + " m)");
    const event = spot("event");
    check(event.sky && w.heightAt(event.x, event.z) < 0, "Event Island's spot: over the north-west sea, in the sky");
    check(w.biomeAt(...U(-0.7, -0.35)) === "f" && kindAt(U(-0.3, -0.12)) === "." && kindAt(U(-0.315, -0.135)) !== ".", "the Forest in the west; the lake, with its little island");
    const farm = [];
    for (let k = 0; k < 40; k++) farm.push(kindAt([U(-0.55, 0.38)[0] - 120 + k * 6, U(-0.55, 0.38)[1]]));
    check(farm.includes("d") && farm.includes("g"), "the Farm Fields in the south-west: rows in its fields");
    check(kindAt(U(0.15, 0.83)) === "s" && kindAt(U(0.58, 0.82)) !== "." && kindAt(U(0.48, 0.66)) === "." && w.heightAt(U(0.88, 0.9)[0] + 20, U(0.88, 0.9)[1]) > 25, "the beach; Luminous Isle over the water; the volcano islet");
    // (what's put there by hand)
    const near = (p, r) => {
      const list = [];
      for (let cx = Math.floor((p[0] - r) / 16); cx <= Math.floor((p[0] + r) / 16); cx++) for (let cz = Math.floor((p[1] - r) / 16); cz <= Math.floor((p[1] + r) / 16); cz++) for (const o of w.objectsIn(cx, cz)) list.push(o.a);
      return list;
    };
    check(near([16, 16], 20).includes("kit.fountain") && near([16, 16], 150).some((a) => /^village\./.test(a)), "the fountain, the benches and the town's houses");
    { const v = near(U(0.42, -0.05), 110); check(v.filter((a) => /^village\.lilac_/.test(a)).length >= 30 && v.filter((a) => a === "kit.fence").length >= 300 && v.filter((a) => /^nature\.flowers@/.test(a)).length >= 60 && v.includes("kit.well") && v.filter((a) => a === "landmark.banner").length === 2, "the Residential Village (stage 5): purple-roofed houses round its loop (" + v.filter((a) => /^village\.lilac_/.test(a)).length + "), white picket fences and flowers in front of each, the well on its green, banners where the road comes in"); }
    const garden = near(U(0.3, 0.25), 60);
    check(garden.includes("kit.garden_pavilion") && garden.filter((a) => a === "kit.wisteria").length === 8 && garden.filter((a) => /^kit\.bed_/.test(a)).length >= 20 && garden.filter((a) => a === "kit.arch_roses").length === 4 && garden.includes("kit.fence"), "the Flower Garden (stage 5): its white pavilion, 8 wisteria trees, flower beds, 4 rose arches, a fence");
    { const farmNear = near(U(-0.55, 0.38), 250); check(near([spot("windmill").x, spot("windmill").z], 30).includes("sunrise.windmill") && near([spot("barn").x, spot("barn").z], 4).includes("kit.barn") && farmNear.filter((a) => a === "kit.wheat_patch").length >= 300 && farmNear.includes("kit.scarecrow") && farmNear.includes("kit.fence") && !farmNear.includes("kit.fence_wood") && farmNear.some((a) => a === "animal.cow" || a === "animal.sheep") && near([spot("barn").x, spot("barn").z], 30).filter((a) => a === "kit.hay_bale").length === 6 && near(U(-0.55, 0.38), 450).filter((a) => a === "kit.veg_patch").length === 35, "the Farm Fields (stage 5): the windmill (10 m), the red barn, golden wheat in the fields, scarecrows, a vegetable patch, white fences round the pastures with cows and sheep, hay bales"); }
    check(near(w.places.beach, 30).includes("sunrise.dock") && near(w.places.beach, 30).includes("sunrise.boat") && near(w.places.lake, 20).includes("sunrise.dock"), "the harbour's dock and a boat; the lake's dock");
    check(!w.objectsIn(0, 0).concat(near(U(0.13, -0.55), 120)).some((o) => (o.a || o) === "nature.waterfall"), "no small waterfalls stacked down a cliff (docs/SIZES.md: one, the cliff's height, later)");
    { const f = near([spot("treehouse").x, spot("treehouse").z], 22); check(f.includes("kit.treehouse") && f.includes("nature.tree@ancient") && f.filter((a) => /^kit\.fairy_mushrooms_/.test(a)).length >= 8, "the Forest (stage 5): the tree house round the giant tree, fairy mushrooms in a ring round it"); }
    check(w.bridges.length === 3 && w.bridges.every((b) => near([b.x, b.z], 4).includes("kit.river_bridge_" + b.L)) && !near(U(-0.01, -0.18), 60).includes("kit.fence_stone"), "the River & Lake (stage 5): a stone bridge where each road crosses a river, as long as the river's wide (" + w.bridges.map((b) => b.road + " " + b.L + " m").join(", ") + ")");
    { const lake = near(U(-0.3, -0.12), 200); check(lake.filter((a) => a === "nature.lily").length >= 100 && lake.includes("kit.gazebo") && near(w.places.lake, 20).filter((a) => a === "kit.bench").length === 2 && near(w.places.lake, 20).filter((a) => a === "landmark.banner").length === 2, "…lily pads on the lake, the gazebo on its island, benches and banners by its dock"); }
    // (stage 2, the block-out: every building as plain blocks at its size, on its spot)
    check(near([spot("castle").x, spot("castle").z], 4).includes("kit.castle") && near([spot("watchtower").x, spot("watchtower").z], 4).includes("kit.watchtower") && near([spot("event").x, spot("event").z], 4).includes("kit.event_island") && near([spot("treehouse").x, spot("treehouse").z], 4).includes("kit.treehouse") && near([spot("green").x, spot("green").z], 4).includes("kit.well") && near([spot("barn").x, spot("barn").z], 4).includes("kit.barn") && near([spot("lighthouse").x, spot("lighthouse").z], 4).includes("kit.lighthouse") && near([spot("castleFalls").x, spot("castleFalls").z], 4).includes("kit.cliff_falls") && near([spot("frozenFalls").x, spot("frozenFalls").z], 4).includes("kit.frozen_falls"), "every building on its spot (stage 5: the real ones): the watchtower, Event Island, the tree house, the well, the barn, the lighthouse, both waterfalls, each on its spot");
    // (stage 4: the Town Plaza finished, with real models)
    const has = (id, a) => near([spot(id).x, spot(id).z], 3).includes(a);
    check(has("clock", "kit.clock_tower") && w.spots.filter((p) => /^stall/.test(p.id)).every((p) => has(p.id, "village.market_stall")) && near([16, 16], 40).filter((a) => a === "landmark.banner").length === 8 && !near([16, 16], 40).some((a) => /^kit\.block_/.test(a)), "the Town Plaza finished: its clock tower, 8 market stalls, 8 banners where the streets come in; no blocks left there");
    { const plaza = near([16, 16], 40); check(plaza.filter((a) => a === "kit.plaza_paving").length === 1 && plaza.filter((a) => a === "kit.lamp_post").length >= 8 && plaza.filter((a) => /^kit\.plaza_bunting/.test(a)).length === 4, "…its paving, tall lamp posts (8 round the fountain and its edge, more along the streets), bunting across each street's mouth"); }
    check(near([spot("frozenFalls").x, spot("frozenFalls").z], 20).filter((a) => a === "kit.ice_crystals").length === 5 && near(U(0.58, 0.82), 30).includes("kit.ice_crystals"), "the Mountain Region and Snowy Peaks (stage 5): the watchtower, the castle's waterfall, the frozen waterfall with crystals round it; crystals on Luminous Isle");
    { const beach = near(w.places.beach, 220); check(near([spot("lighthouse").x, spot("lighthouse").z], 4).includes("kit.lighthouse") && near(w.places.beach, 30).includes("kit.sailboat") && beach.filter((a) => a === "kit.beach_umbrella").length >= 5 && beach.filter((a) => a === "kit.sun_lounger").length >= 10 && beach.includes("kit.surfboard") && beach.filter((a) => a === "kit.palm_tree").length >= 20, "Beach & Harbor (stage 5): the lighthouse, a sailing boat off the dock, umbrellas, sun loungers and surfboards on the beach, palms"); }
    check(w.heightAt(spot("castleFalls").x, spot("castleFalls").z) + 25 < w.heightAt(castle.x, castle.z), "…the castle's waterfall at the foot of its cliff");
    // ----- The checks -----
    const t1 = performance.now();
    const r = w.check();
    check(r.ok, "Every check passes (" + r.checks.map((c) => c.id + (c.ok ? "" : " FAILED: " + c.text)).join(", ") + "; " + Math.round(performance.now() - t1) + " ms)");
    check(r.checks.length === 9 && r.checks.find((c) => c.id === "access").ok && r.checks.find((c) => c.id === "walk").ok && r.checks.find((c) => c.id === "spots").ok && r.checks.find((c) => c.id === "same").ok, "…the places reachable on foot from the plaza, a short run away, and the same every time (" + Object.entries(r.numbers.minutes).map(([k, m]) => k + " " + m).join(", ") + " minutes)");
    check(JSON.stringify(explore.makeExplore().objectsIn(3, 4)) === JSON.stringify(w.objectsIn(3, 4)), "…made again: the same things in the same places");
    // ----- The preview: ⋮ → New Explore world preview -----
    const go = await menuItem(/New Explore world preview/);
    check(Boolean(go), "⋮ has New Explore world preview (for review)");
    go.click();
    check(await until(() => worldNow && worldGame.map.id === "explorePreview" && worldShown && worldShown.land.big && worldWalk && worldShown.settled(), 120000), "…it opens");
    const land = worldShown.land;
    check(land.bounds.join() === "-127,-95,129,97" && land.inside(-127, -95) && !land.inside(129, 0) && /4\.1 × 3\.1/.test(String(land.km)), "…4 × 3 km (" + land.km + " km)");
    check(JSON.stringify(land.chunk(0, 0).data.objects) === JSON.stringify(w.objectsIn(0, 0)), "…its land is the layout's");
    check(/nothing here is saved/.test($("worldWhose").textContent) && $("worldBuildButton").hidden, "…look only, nothing saved (" + $("worldWhose").textContent + ")");
    check(worldShown.groundAt(...worldShown.toScene(16, 26)) > 2.5, "…you arrive in the Town Plaza");
    {
      // (the drawing budget where everyone arrives (docs/PERFORMANCE.md: Low is the phone's, 150 draws, 300,000 triangles; a computer 300, 1 million))
      await wait(1500);
      const q = worldQuality();
      const [calls, tris] = q === "low" ? [150, 300000] : [300, 1000000];
      const st = worldShown.view.stats();
      check(st.calls > 0 && st.calls <= calls && st.triangles <= tris, "…the Town Plaza within the " + (q === "low" ? "phone" : "computer") + " budget at " + q + " quality: " + st.calls + " draws (" + calls + "), " + Math.round(st.triangles / 1000) + "k triangles (" + tris / 1000 + "k)");
    }
    check(worldShown.entries.some((e) => e.a === "kit.clock_tower") && worldShown.entries.filter((e) => e.a === "village.market_stall").length === 8 && worldShown.entries.filter((e) => e.a === "landmark.banner").length === 8, "…the plaza's clock tower, 8 market stalls and 8 banners round the fountain");
    { let model = false; worldShown.view.scene.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => m && m.name === "roof_tiles_plaza")) model = true; }); check(model, "…the clock tower drawn by its Blender model (plaza_clock_tower.glb), not the block"); }
    { const names = new Set(); worldShown.view.scene.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => m && names.add(m.name))); check(["plaza_paving", "bunting_flags", "lamp_iron"].every((n) => names.has(n)), "…the paving, the bunting and the lamp posts drawn by their models"); }
    check(worldShown.far().reach >= 800 && worldShown.far().landmarks >= 8 && worldShown.far().landmarks < w.landmarks.length && worldShown.view.scene.getObjectByName("farThings").visible, "…from the plaza you see far: the land out to " + worldShown.far().reach + " m, the far-off landmarks' stand-ins (" + worldShown.far().landmarks + " of " + w.landmarks.length + ": the castle, the lighthouse, the waterfalls…; not the clock tower, drawn up close), one thing to draw");
    { const c = worldShown.entries.find((e) => e.a === "kit.clock_tower"); const [x, z] = worldShown.toScene(c.x, c.z); check(worldShown.bumpsNear(x, z).some((b) => b.top >= 18), "…you can't walk through the clock tower (it's 18 m)"); }
    const rep = await menuItem(/Island report/);
    check(Boolean(rep), "⋮ has the report");
    rep.click();
    check(await until(() => $("worldIsleDialog") && $("worldIsleDialog").open, 20000), "…it opens");
    const dlg = $("worldIsleDialog");
    check(/Explore world report/.test(dlg.textContent) && dlg.querySelectorAll(".worldIsleChecks li.ok").length === 9, "…9 checks, each ticked");
    const map = dlg.querySelector("canvas.worldIsleMap");
    check(map && map.width === 1024 && map.height === 768 && dlg.querySelectorAll(".worldIsleLayers button").length === 6, "…its map (1024 × 768, a pixel every 4 m), 6 layers");
    dlg.close();
    // ----- Explore: it goes to the new world -----
    const home = await menuItem(/Back to my island/);
    home.click();
    check(await until(() => worldNow && !worldGame.map.preview && !worldGame.map.big && worldShown && worldWalk && worldShown.settled(), 90000), "Back home");
    $("worldTravel").click();
    check(await until(() => worldNow && worldGame.map.big && worldGame.map.id === "bigWorld" && worldShown && worldWalk && worldShown.settled(), 120000) && Boolean(worldShown.land.isle) && worldShown.land.bounds.join() === "-127,-95,129,97" && JSON.stringify(worldShown.land.chunk(0, 0).data.objects) === JSON.stringify(w.objectsIn(0, 0)), "Explore goes to the new world now (the product owner, 18 December 2026): 4 × 3 km, the same layout");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
