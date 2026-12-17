// Sunrise World: the new Explore world, laid out from the product owner's picture (docs/design/EXPLORE_WORLD_PRD.md): 4096 × 3072 m; the village in the middle (its fountain square, houses, roads out), the mountains with snow, the castle's plateau, the forest, the farm's fields, the valley's waterfalls, the lake, rivers with bridges, the beach with the dock and a boat, Luminous Isle and the volcano islet over the water; every check passes; the same every time; ⋮ → New Explore world preview (look only, nothing saved); the report (checks, maps); today's Explore world unchanged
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
    check(explore.EXPLORE.width === 4096 && explore.EXPLORE.depth === 3072 && w.bounds.join() === "-127,-95,129,97", "4096 × 3072 m, north up, the village's fountain in the middle (" + w.bounds.join(", ") + "; made in " + made + " ms)");
    check(kindAt([16, 16]) === "k" && Math.abs(w.heightAt(16, 60) - 3) < 0.01 && w.houses >= 40, "Sunrise Village: its stone square, level, " + w.houses + " houses");
    let top = 0;
    let snow = false;
    for (let u = -0.4; u < 0.5; u += 0.02) {
      for (let v = -0.9; v < -0.5; v += 0.02) {
        const [x, z] = U(u, v);
        const h = w.heightAt(x, z);
        if (h > top) top = h;
        if (w.kindAt(x, z, h, 0) === "w") snow = true;
      }
    }
    check(top > 120 && snow, "Frostpeak Mountains in the north: " + Math.round(top) + " m, with snow");
    check(Math.abs(w.heightAt(...U(0.665, -0.625)) - 42) < 4, "the castle's plateau, high and level where the castle goes (" + w.heightAt(...U(0.665, -0.625)).toFixed(1) + " m)");
    check(w.biomeAt(...U(-0.6, -0.35)) === "f" && w.heightAt(...U(-0.74, 0.36)) > 30, "the Verdant Forest in the west; Silverfall's high cliff in the south-west");
    check(kindAt(U(-0.37, 0.14)) === "." && kindAt(U(-0.17, -0.1)) === ".", "the lake below the valley; a river by the village");
    const farm = [];
    for (let k = 0; k < 40; k++) farm.push(kindAt([U(0.55, 0.1)[0] - 120 + k * 6, U(0.55, 0.1)[1]]));
    check(farm.includes("d") && farm.includes("g"), "the Golden Fields Farm: rows in its fields");
    check(kindAt(U(0.075, 0.83)) === "s" && kindAt(U(0.58, 0.82)) !== "." && kindAt(U(0.48, 0.66)) === "." && w.heightAt(U(0.86, 0.9)[0] + 20, U(0.86, 0.9)[1]) > 25, "Blossom Beach; Luminous Isle over the water; the volcano islet");
    // (what's put there by hand)
    const all = [];
    const near = (p, r) => {
      const list = [];
      for (let cx = Math.floor((p[0] - r) / 16); cx <= Math.floor((p[0] + r) / 16); cx++) for (let cz = Math.floor((p[1] - r) / 16); cz <= Math.floor((p[1] + r) / 16); cz++) for (const o of w.objectsIn(cx, cz)) list.push(o.a);
      return list;
    };
    all.push(...near([16, 16], 20));
    check(all.includes("kit.fountain") && near([16, 16], 150).some((a) => /^village\./.test(a)), "the fountain, the benches and the village's houses");
    check(near(U(0.41, -0.04), 30).includes("sunrise.windmill") && near(U(0.55, 0.1), 200).includes("kit.fence_wood") && near(U(0.55, 0.1), 200).some((a) => a === "animal.cow" || a === "animal.sheep"), "the farm's windmill, fences, cows and sheep");
    check(near(U(0.07, 0.75), 200).includes("sunrise.dock") && near(U(0.07, 0.75), 200).includes("sunrise.boat"), "the dock and a boat at the beach");
    let falls = 0;
    for (const p of [U(0.02, -0.44), U(0.7, -0.37), U(-0.6, 0.31)]) falls += near(p, 120).filter((a) => a === "nature.waterfall").length;
    check(falls >= 8, "waterfalls: where the mountain river starts, off the castle's cliff, Silverfall's (" + falls + ")");
    check(near(U(-0.17, -0.06), 120).includes("kit.fence_stone"), "a bridge's railings where the forest road crosses the river");
    // ----- The checks -----
    const t1 = performance.now();
    const r = w.check();
    check(r.ok, "Every check passes (" + r.checks.map((c) => c.id + (c.ok ? "" : " FAILED: " + c.text)).join(", ") + "; " + Math.round(performance.now() - t1) + " ms)");
    check(r.checks.length === 7 && r.checks.find((c) => c.id === "access").ok && r.checks.find((c) => c.id === "same").ok, "…the places reachable on foot from the village, and the same every time");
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
    check(worldShown.groundAt(...worldShown.toScene(16, 26)) > 2.5, "…you arrive in the village square");
    const rep = await menuItem(/Island report/);
    check(Boolean(rep), "⋮ has the report");
    rep.click();
    check(await until(() => $("worldIsleDialog") && $("worldIsleDialog").open, 20000), "…it opens");
    const dlg = $("worldIsleDialog");
    check(/Explore world report/.test(dlg.textContent) && dlg.querySelectorAll(".worldIsleChecks li.ok").length === 7, "…7 checks, each ticked");
    const map = dlg.querySelector("canvas.worldIsleMap");
    check(map && map.width === 1024 && map.height === 768 && dlg.querySelectorAll(".worldIsleLayers button").length === 6, "…its map (1024 × 768, a pixel every 4 m), 6 layers");
    dlg.close();
    // ----- Today's Explore world: as it was -----
    const home = await menuItem(/Back to my island/);
    home.click();
    check(await until(() => worldNow && !worldGame.map.preview && !worldGame.map.big && worldShown && worldWalk && worldShown.settled(), 90000), "Back home");
    $("worldTravel").click();
    check(await until(() => worldNow && worldGame.map.big && worldGame.map.id !== "explorePreview" && worldShown && worldWalk && worldShown.settled(), 120000) && !worldShown.land.isle && worldShown.land.bounds.join() === "-32,-32,32,32", "Explore still goes to today's world (1 × 1 km) until the product owner approves the new one");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
