// Sunrise World: the garden at home, stage 1 (docs/design/CORE_GARDEN_PRD.md): the starter pack and the free garden bed
// by your house; the hotbar is the garden's (tools, seeds; no props) outside Build and props in Build; planting in the
// bed's spots (refused away from a bed); growing by the server's clock (the pretend one moved on), harvesting, wilting
// after a day and watering back; the Shop's Seeds tab (buying); selling (coins up), the daily limit; digging up (the
// seed back); Build keeping plants (no moving their bed, nothing put on them); 500 plants within the triangle budget
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const G = () => garden().state;
const slot = (id) => document.querySelector('#worldHotbar [data-item="' + id + '"]');
const button = () => document.getElementById("worldGarden");
const words = () => (button().querySelector("span:last-child") || {}).textContent;
const note = () => (document.getElementById("worldNote") || {}).textContent || "";
const coins = () => (FB.ledger || []).filter((r) => r.user === FB.me.id).reduce((a, r) => a + r.amount, 0);
const H = 3600 * 1000;
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.freeBed = true; // (the free garden bed: given here)
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && G() && G().drawn, 90000), "World opens with a garden");
    check(G().basket["seed.veg.carrot"] === 3 && G().basket["seed.veg.lettuce"] === 3 && G().basket["seed.flower.tulip"] === 2, "the starter pack: 3 carrot, 3 lettuce, 2 tulip seeds");
    const bedNow = () => worldShown.entries.find((e) => e.a === "garden.bed_raised");
    const cottage = worldShown.entries.find((e) => e.a === "sunrise.cottage");
    check(await until(() => bedNow() && cottage && Math.hypot(bedNow().x - cottage.x, bedNow().z - cottage.z) < 14, 20000), "a free garden bed by your house");
    check(await until(() => FB.chunks.some((c) => c.data.objects.some((o) => o.a === "garden.bed_raised")), 8000), "…saved with your island");
    const bed = bedNow();
    const f = worldShown.footOf(bed);
    const spot = { x: f.x - 0.5 * f.hx, z: f.z + 0.6 * f.hz }; // (a spot by its near edge: the bed's turned 0)
    const byBed = () => worldWalk.goTo(spot.x, f.z + f.hz + 0.55, Math.PI);

    // ----- The hotbar: the garden's -----
    check(await until(() => document.querySelector("#worldHotbar.garden") && slot("tool.can") && slot("tool.trowel") && slot("tool.basket") && slot("seed.veg.carrot")), "the hotbar: watering can, trowel, basket, seeds");
    check(!slot("nature.tree") && !slot("kit.bench"), "…no props in it");
    check(/3/.test(slot("seed.veg.carrot").textContent), "…how many seeds you have");

    // ----- Planting in the bed; refused away from it -----
    worldWalk.goTo(f.x + 25, f.z + 25, 0);
    await wait(200);
    slot("seed.veg.carrot").click();
    check(await until(() => !button().hidden && words() === "Plant") && slot("seed.veg.carrot").getAttribute("aria-pressed") === "true", "holding carrot seeds: the button says Plant");
    button().click();
    check(await until(() => /garden bed/.test(note())) && !G().plants.length, "away from a bed: refused (\"Seeds go in a garden bed\")");
    byBed();
    await wait(200);
    button().click();
    check(await until(() => G().plants.length === 1 && G().plants[0].kind === "veg.carrot"), "by the bed: Plant: a carrot in it");
    const p0 = G().plants[0];
    const spots = [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0], [0.5, 0], [-0.5, 0.6], [0.5, 0.6]].map(([a, b]) => ({ x: f.x + a * f.hx, z: f.z + b * f.hz }));
    check(spots.some((s) => Math.hypot(s.x - p0.x, s.z - p0.z) < 0.05), "…neatly in one of its 6 spots");
    check(G().basket["seed.veg.carrot"] === 2, "…one seed used");
    check(await until(() => G().drawn.layers > 0, 20000), "…drawn on the island");
    check(await until(() => G().drawn.moving > 0, 3000), "…growing in (a springy grow)");
    const soil = f.y0 + (f.y1 - f.y0) * 0.79;
    check(await until(() => G().drawn.yOf(p0.id) !== null) && Math.abs(G().drawn.yOf(p0.id) - soil) < 0.01, "…its foot on the bed's soil, not floating (" + (G().drawn.yOf(p0.id) || 0).toFixed(3) + " m; the bed " + f.y0.toFixed(3) + "–" + f.y1.toFixed(3) + ")");
    check(await until(() => G().ringOn && G().ringOn.colour === 0x7bd389 && !(Math.hypot(G().ringOn.x - p0.x, G().ringOn.z - p0.z) < 0.05)), "…still holding seeds: a green ring on the next free spot");

    // ----- Growing by the server's clock; harvesting -----
    FB.gardenShift = 31 * 60 * 1000;
    await garden().reload();
    slot("seed.veg.carrot").click(); // (let go of the seeds: empty hands)
    check(await until(() => words() === "Harvest"), "31 minutes later: the carrot's grown (the button says Harvest)");
    check(await until(() => G().ringOn && G().ringOn.colour === 0xffd43b), "…a gold ring on it");
    button().click();
    check(await until(() => G().basket["veg.carrot"] === 1 && !G().plants.length), "Harvest: a carrot in your basket, the plant gone");

    // ----- Wilting after a day; watering brings it back -----
    slot("seed.veg.lettuce").click();
    button().click();
    await until(() => G().plants.length === 1);
    FB.gardenShift += 30 * H;
    await garden().reload();
    const lettuce = () => G().plants[0];
    check(lettuce().grown >= 86399 && lettuce().grown <= 86401, "a lettuce left 30 hours: grew only the day its watering lasted (" + Math.round(lettuce().grown) + " s)");
    slot("tool.can").click();
    check(await until(() => words() === "Water"), "holding the watering can: Water");
    check(await until(() => G().ringOn && G().ringOn.colour === 0x5ab0f0 && Math.hypot(G().ringOn.x - lettuce().x, G().ringOn.z - lettuce().z) < 0.05), "…a blue ring on the lettuce you'd water");
    const before = lettuce().watered_at;
    button().click();
    check(await until(() => lettuce().watered_at > before), "Water: watered again (it grows on)");
    check(await until(() => G().drawn.moving > 0, 3000), "…and it wiggles happily");

    // ----- The seed shop: the Shop window's Seeds tab -----
    $("worldShop").click();
    check(await until(() => document.querySelector('#worldCoinsDialog [data-tab="seeds"]')), "the Shop has a Seeds tab");
    document.querySelector('#worldCoinsDialog [data-tab="seeds"]').click();
    check(await until(() => document.querySelectorAll("#worldCoinsDialog .worldSeedCard").length >= 5), "…its seed cards (radish, carrot, lettuce, tomato, tulip)");
    const radishCard = document.querySelector('#worldCoinsDialog [data-seed="veg.radish"]');
    check(/Grows in 5 min/.test(radishCard.textContent) && /sells for 3/.test(radishCard.textContent), "…each saying how long it grows and what it's worth");
    const c0 = coins();
    radishCard.querySelector('[data-buy="5"]').click();
    check(await until(() => coins() === c0 - 10 && G().basket["seed.veg.radish"] === 5 && worldGame.coinData.coins === c0 - 10), "Buy 5 radish seeds: 10 coins (the coins shown too)");
    check(await until(() => /You have 5/.test(radishCard.textContent)), "…the card says you have 5");
    $("worldCoinsDialog").close();

    // ----- Selling, the daily limit; the basket's way to the seed shop -----
    await until(() => !$("worldCoinsDialog"));
    slot("tool.basket").click();
    check(await until(() => document.querySelector('#worldGardenBasket [data-item="veg.carrot"]')), "the basket: your carrot");
    const c1 = coins();
    document.querySelector('#worldGardenBasket [data-item="veg.carrot"] [data-sell="1"]').click();
    check(await until(() => coins() === c1 + 5 && worldGame.coinData.coins === c1 + 5), "Sell: 5 coins (and the coins shown)");
    FB.basket[FB.me.id]["veg.lettuce"] = 40;
    G().basket["veg.lettuce"] = 40;
    document.getElementById("worldGardenBasket").close();
    await until(() => !document.getElementById("worldGardenBasket"));
    await garden().openBasket();
    await until(() => document.querySelector('#worldGardenBasket [data-item="veg.lettuce"] [data-sell="40"]'));
    document.querySelector('#worldGardenBasket [data-item="veg.lettuce"] [data-sell="40"]').click();
    check(await until(() => /150 coins/.test(note())) && coins() === c1 + 5, "selling over today's 150 coins: refused");
    document.querySelector('#worldGardenBasket [data-shop="seeds"]').click();
    check(await until(() => $("worldCoinsDialog") && document.querySelector('#worldCoinsDialog [data-tab="seeds"][aria-pressed="true"]')), "the basket's \"Shop for seeds\": the Shop at its Seeds tab");
    $("worldCoinsDialog").close();
    await until(() => !$("worldCoinsDialog"));

    // ----- Digging up: the seed back before it sprouts -----
    slot("seed.veg.radish").click();
    button().click();
    await until(() => G().plants.length === 2);
    const radish = G().plants.find((p) => p.kind === "veg.radish");
    worldWalk.goTo(radish.x, f.z + f.hz + 0.55, Math.PI);
    await wait(200);
    slot("tool.trowel").click();
    check(await until(() => words() === "Dig up"), "holding the trowel: Dig up");
    button().click();
    check(await until(() => !G().plants.some((p) => p.id === radish.id) && G().basket["seed.veg.radish"] === 5), "Dig up a just-planted radish: its seed back");

    // ----- Build keeps the plants; its hotbar is props -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    check(await until(() => !document.querySelector("#worldHotbar.garden")), "in Build: the hotbar isn't the garden's");
    worldBuilder.select(bed);
    worldBuilder.dragTo(bed.x + 4, bed.z);
    check(Math.abs(bedNow().x - bed.x) < 0.01, "Build: a bed with plants in it won't move");
    worldBuilder.select(null);
    const p = lettuce();
    const [px, pz] = worldShown.toTiles(p.x, p.z);
    worldBuilder.pickTray({ id: "kit.bench", w: 1, name: "Bench" });
    await worldBuilder.tapTile(px, pz);
    check(!worldShown.entries.some((e) => e.a === "kit.bench" && Math.hypot(e.x - px, e.z - pz) < 1), "…and won't put a bench on a plant");
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    check(await until(() => document.querySelector("#worldHotbar.garden")), "back to play: the garden's hotbar again");

    // ----- 500 plants: the draw calls and triangles -----
    const models = ["garden.plant_mound", "garden.plant_sprout", "garden.crop_carrots", "garden.crop_lettuce", "garden.crop_radish", "garden.plant_tulip", "garden.crop_tomato_tripod"];
    const me = worldWalk.spot();
    const many = Array.from({ length: 500 }, (_, i) => ({ id: "t" + i, model: models[i % models.length], light: "garden.plant_sprout", lightSize: 1.6, x: me.x + (i % 25) - 12, y: 0.5, z: me.z + Math.floor(i / 25) - 10, turn: i, size: i % 3 ? 1 : 0.55, wilted: i % 4 === 0 })).map((q) => Object.assign(q, { d: Math.hypot(q.x - me.x, q.z - me.z) })).sort((a, b) => a.d - b.d);
    clearInterval(G().timer); // (its own once-a-minute redraw: not while these are measured)
    await G().drawn.set(many);
    await wait(1500);
    let plantTriangles = 0;
    worldShown.view.scene.getObjectByName("garden").children.forEach((l) => (plantTriangles += ((l.geometry.index ? l.geometry.index.count : l.geometry.attributes.position.count) / 3) * l.count));
    const info = worldShown.view.renderer.info.render;
    log("info", "500 plants: " + G().drawn.layers + " layers, " + Math.round(plantTriangles) + " triangles; the whole view: " + info.calls + " draw calls, " + info.triangles + " triangles");
    check(G().drawn.layers <= 30, "500 plants in at most 30 layers (" + G().drawn.layers + ")");
    check(plantTriangles <= 70000, "…the garden within a phone's triangle budget (Low quality): " + Math.round(plantTriangles).toLocaleString() + " (70,000 at most, whatever its size)");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
