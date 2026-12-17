// Sunrise World: animals (real animated models, CC0): Build → Animals, put down sheep, a cow, a little bird and a duck; they wander round their spot (land animals on land, the duck on the water), saved
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    check(document.querySelector('#worldCats [data-cat="animals"]'), "Build: an Animals tab");
    await worldShowTray("animals");
    const ids = ["animal.sheep", "animal.cow", "animal.pig", "animal.horse", "animal.chick", "animal.duck"];
    check(ids.every((id) => document.querySelector('#worldTray [data-item="' + id + '"]')), "…sheep, a cow, a pig, a horse, a little bird, a duck");
    check(["animal.fox", "animal.deer", "animal.shiba", "animal.alpaca", "animal.pug", "animal.frog"].every((id) => document.querySelector('#worldTray [data-item="' + id + '"]')), "…and a fox, a deer, a Shiba dog, an alpaca, a pug, a frog");
    check(await until(() => document.querySelector('#worldTray [data-item="animal.sheep"] img[src^="data:image"]'), 20000), "…with their pictures");
    for (const [id, x, z] of [["animal.sheep", 12.5, 20.5], ["animal.cow", 20.5, 20.5], ["animal.chick", 13.5, 22.5]]) { worldBuilder.pickTray({ id, w: 1 }); await worldBuilder.tapTile(x, z); }
    // (the duck: on a pond painted south of your island: it's on the land now, no sea round it)
    const pond = [];
    for (let i = 6; i < 32; i++) for (let j = 27; j < 32; j++) pond.push({ i, j, kind: "." });
    worldShown.setTiles(pond);
    worldBuilder.pickTray({ id: "animal.duck", w: 1 });
    await worldBuilder.tapTile(20.5, 30.5);
    worldBuilder.pickTray(null);
    worldBuilder.select(null);
    const duck = worldShown.entries.find((e) => e.a === "animal.duck" && Math.abs(e.x - 20.5) < 0.6 && Math.abs(e.z - 30.5) < 0.6);
    check(duck && worldShown.groundAt(...worldShown.toScene(duck.x, duck.z)) === null, "a duck goes on the water");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    check(await until(() => ids.slice(0, 1).concat(["animal.cow", "animal.chick", "animal.duck"]).every((id) => FB.chunks.some((c) => c.data.objects.some((o) => o.a === id))), 6000), "all saved");
    const sheep = worldShown.entries.find((e) => e.a === "animal.sheep" && e.x === 12.5 && e.z === 20.5); // (yours: there are sheep on the farm too)
    const a = worldShown.actor(sheep);
    check(await until(() => a && a.object.children[0].children.length > 0, 20000), "the sheep is there (its model loaded)");
    const body = a.object.children[0];
    { const T = (await worldModule("render/engine3d.js")).THREE; const bx = new T.Box3().setFromObject(a.object, true); const h = bx.max.y - bx.min.y; check(h > 0.6 && h < 0.9, "…sheep-sized next to you (" + h.toFixed(2) + " tall; you're 1.25)"); }
    const start = body.position.clone();
    let moved = false;
    // (time goes by: it wanders)
    for (let i = 0; i < 400 && !moved; i++) { a.tick(0.05); if (body.position.distanceTo(start) > 0.3) moved = true; }
    check(moved, "the sheep wanders about (" + body.position.distanceTo(start).toFixed(2) + " from its spot)");
    let onLand = true;
    const p = new (await worldModule("render/engine3d.js")).THREE.Vector3();
    for (let i = 0; i < 600; i++) { a.tick(0.05); p.set(0, 0, 0); body.localToWorld(p); if (worldShown.groundAt(p.x, p.z) === null) onLand = false; }
    check(onLand, "…always on land");
    const d = worldShown.actor(duck);
    await until(() => d && d.object.children[0].children.length > 0, 20000);
    let onWater = true;
    for (let i = 0; i < 600; i++) { d.tick(0.05); p.set(0, 0, 0); d.object.children[0].localToWorld(p); if (worldShown.groundAt(p.x, p.z) !== null) onWater = false; }
    check(onWater, "the duck always stays on the water");
    // (they don't get in your way)
    worldWalk.goTo(...worldShown.toScene(12.5, 21.6), 0);
    check(!worldShown.bumps.some((b) => b.e && /^animal\./.test(b.e.a)), "animals don't stop you walking");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
