// Sunrise World, the big world (16 × 16 km): the land worked out from a seed near you (only your island saved at the start), pieces coming and going as you go, the far-off land, a causeway out to the open land, fast travel on the map (near you, this area, the whole world), building out there (only that piece saved, smooth hills raised), how far you see, and phones: a finger on the stick never turns the camera
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const budget = () => ({ low: [150, 150000, "phone"], medium: [250, 400000, "tablet"], high: [400, 1000000, "computer"] })[worldQuality()]; // (docs/WORLD-ASSETS.md section 6)
const mine = () => FB.chunks.filter((c) => c.world === FB.worlds[0].id);
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-world-quality");
    localStorage.removeItem("sunrise-world-distance");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 60000), "World opens");
    check(await until(() => worldShown.settled(), 30000), "…and the land round you is ready");
    // ----- Only your island is saved: the rest is worked out from the seed -----
    check(mine().length === 4 && mine().every((c) => c.cx >= 0 && c.cx <= 1 && c.cz >= 0 && c.cz <= 1), "a new world saves only your island (4 pieces; the mainland and the open world are worked out)");
    check(await until(() => FB.worlds[0].settings.big === 2), "…marked as a big world (so the causeways aren't added again)");
    const shown = worldShown;
    const land = shown.land;
    check(land && land.span === 512 && shown.world.maxI - shown.world.minI === 16384, "the world is 16 × 16 km (16 384 tiles, 1024 × 1024 pieces)");
    const r = shown.distance();
    check(shown.pieceCount() === (2 * r + 1) * (2 * r + 1) && shown.bounds.maxI - shown.bounds.minI === (2 * r + 1) * 16, "only the land near you is shown (" + shown.pieceCount() + " pieces, " + r + " each way)");
    check(Boolean(shown.view.scene.getObjectByName("farLand")), "…with the far-off land out to the mist");
    const s1 = shown.view.stats();
    check(s1.calls < budget()[0] && s1.triangles < budget()[1], "within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s1.calls + " draw calls, " + Math.round(s1.triangles / 1000) + "k triangles)");
    // (the same seed, the same land: on every device)
    const terrain = await worldModule("terrain.js");
    const again = terrain.makeLand(terrain.seedOf(worldNow.id), new Map(), 16);
    const a = JSON.stringify(land.chunk(40, -30).data);
    check(a === JSON.stringify(again.chunk(40, -30).data) && land.corners(40, -30).join() === again.corners(40, -30).join(), "the same seed gives the same land (tiles, things, heights)");
    const other = terrain.makeLand(12345, new Map(), 16);
    let differ = 0;
    for (let k = 0; k < 60; k++) if (Math.abs(land.height(k * 97, -k * 61) - other.height(k * 97, -k * 61)) > 0.01) differ++;
    check(differ > 30, "…another seed, other land (" + differ + " of 60 spots differ)");
    const d = land.chunk(40, -30).data;
    check(d.smooth === 1 && d.tiles.length === 256 && !d.heights && land.corners(40, -30).length === 289, "the open land is smooth (heights at the corners), not steps");
    // (all kinds of land, somewhere in the world)
    const seen = new Set();
    for (let k = 0; k < 4000; k++) { const l = land.look(16 + Math.cos(k * 2.399) * k * 2, 16 + Math.sin(k * 2.399) * k * 2); seen.add(l.t); }
    check(["g", "s", ".", "k", "w"].every((t) => seen.has(t)), "meadows, beaches, seas and lakes, rock and snow on the mountains (" + [...seen].join("") + ")");
    // ----- The causeway east: from your island over the sea to the open land -----
    let dry = true;
    for (let i = 28; i <= 90; i++) if (shown.groundAt(...shown.toScene(i + 0.5, 16)) === null) dry = false;
    check(dry, "a causeway east from your island, over the mainland and the sea, to the open land (you can walk it)");
    check(shown.tileAt(70, 15).kind === "p" && shown.tileAt(70, 15).smooth, "…a path on the smooth land");
    // ----- Fast travel: the map -----
    $("worldMap").click(); await wait(300);
    check($("worldMapDialog") && !document.querySelector(".worldMapZooms").hidden && document.querySelectorAll(".worldMapZooms [data-zoom]").length === 3, "Map: Near you, This area, Whole world");
    document.querySelector('[data-zoom="world"]').click(); await wait(400);
    check(document.querySelector('[data-zoom="world"]').getAttribute("aria-pressed") === "true" && $("worldMapCanvas").width > 100, "Whole world: the land from far off");
    // (a spot on the land, about 1.5 km away: found from the seed)
    let far = null;
    for (let k = 0; k < 8000 && !far; k++) { const x = 16 + Math.cos(k * 2.399) * (1500 + k * 0.2), z = 16 + Math.sin(k * 2.399) * (1500 + k * 0.2); const l = land.look(x, z); if (l.t === "g" && l.h > 1 && l.h < 12 && land.look(x + 6, z).t === "g" && land.look(x, z + 6).t === "g") far = [x, z]; }
    const rect = $("worldMapCanvas").getBoundingClientRect();
    const span = shown.world.maxI - shown.world.minI;
    $("worldMapCanvas").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: rect.left + ((far[0] - shown.world.minI) / span) * rect.width, clientY: rect.top + ((far[1] - shown.world.minJ) / span) * rect.height }));
    await wait(100);
    check(!$("worldMapGo").disabled, "tap a spot far off: Go here");
    $("worldMapGo").click();
    check(await until(() => { const p = worldWalk.spot(); const [i, j] = shown.toTiles(p.x, p.z); return Math.hypot(i - far[0], j - far[1]) < 40; }, 20000), "…and you're there (" + JSON.stringify(worldWalk.spot()) + ")");
    check(await until(() => shown.settled() && Math.abs(shown.middle()[0] - far[0] / 16) < 4 && Math.abs(shown.middle()[1] - far[1] / 16) < 4, 30000), "the land there comes, a few pieces at a time");
    check(shown.pieceCount() <= (2 * r + 3) * (2 * r + 3) && shown.tileAt(16, 16) === null, "…and the land back home is put away (" + shown.pieceCount() + " pieces now)");
    check(mine().length === 4, "(travelling saves nothing)");
    // ----- Building out there: only that piece is saved -----
    const me = worldWalk.spot();
    const [ti, tj] = shown.toTiles(me.x, me.z);
    const spot = { x: Math.floor(ti) + 2.5, z: Math.floor(tj) + 0.5 };
    await shown.ensure("sunrise.lantern");
    check(shown.add({ a: "sunrise.lantern", x: spot.x, z: spot.z, r: 0, w: 1 }), "put a lantern out on the open land");
    const ci = Math.floor(spot.x / 16), cj = Math.floor(spot.z / 16);
    const before = shown.groundAt(...shown.toScene(spot.x + 1, spot.z));
    check(shown.setTiles([{ i: Math.floor(spot.x) + 1, j: Math.floor(spot.z), level: 3 }]) && shown.groundAt(...shown.toScene(spot.x + 1, spot.z)) > before + 0.5, "raise the smooth land: a soft mound (" + before.toFixed(2) + " → " + shown.groundAt(...shown.toScene(spot.x + 1, spot.z)).toFixed(2) + ")");
    worldSaveSoon();
    const piece = () => mine().find((c) => c.cx === ci && c.cz === cj);
    check(await until(() => piece() && /Saved/.test($("worldSaved").textContent), 8000), "saved: that one piece is added to your world (" + mine().length + " pieces)");
    check(piece() && piece().data.smooth === 1 && piece().data.objects.some((o) => o.a === "sunrise.lantern") && typeof piece().data.lift === "string" && piece().data.lift.length === 256 && !piece().data.heights, "…its tiles, your lantern and the raised spot (the heights come from the seed)");
    check(piece().data.objects.some((o) => /^nature\./.test(o.a)) || land.chunk(ci, cj).data.objects.length === 0, "…and what grew there stays");
    const where = worldWalk.spot();
    // ----- How far you see -----
    worldPickDistance(); await wait(100);
    document.querySelector('#worldDistanceDialog [data-distance="near"]').click();
    check(shown.distance() === r - 1 && localStorage.getItem("sunrise-world-distance") === "near", "How far you see: Near (one piece less each way)");
    check(await until(() => shown.settled() && shown.pieceCount() <= (2 * r + 1) * (2 * r + 1), 20000), "…fewer pieces shown (" + shown.pieceCount() + ")");
    localStorage.removeItem("sunrise-world-distance");
    // ----- Walking: only what's near can stop you -----
    check(shown.bumpsNear(where.x, where.z).length < shown.bumps.length || shown.bumps.length < 5, "walking only checks the things near you (" + shown.bumpsNear(where.x, where.z).length + " of " + shown.bumps.length + ")");
    // ----- Phones: a finger on the stick never turns the camera -----
    const c = shown.view.controls;
    c._pointers.length = 0; c._pointers.push(1); c._pointerPositions[1] = { x: 100, y: 100 };
    c._onPointerMove({ pointerId: 2, pointerType: "touch", pageX: 700, pageY: 500, clientX: 700, clientY: 500 });
    check(c._pointerPositions[2] === undefined, "the camera ignores a second finger that didn't start on the picture (the stick)");
    c._onPointerUp({ pointerId: 2, pointerType: "touch" });
    check(c._pointers.length === 1 && c._pointers[0] === 1, "…and letting go of the stick doesn't let go of the camera finger");
    c._pointers.length = 0; delete c._pointerPositions[1];
    // ----- Open it again: your lantern and the mound are still there -----
    $("worldBack").click(); await wait(400);
    $("worldCard").click();
    check(await until(() => worldShown && worldShown !== shown && worldWalk && worldShown.settled(), 60000), "open World again: back where you were, far out");
    check(worldShown.entries.some((e) => e.a === "sunrise.lantern" && Math.abs(e.x - spot.x) < 0.01) && worldShown.tileAt(Math.floor(spot.x) + 1, Math.floor(spot.z)).level === 3, "…your lantern and the raised land are there");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
