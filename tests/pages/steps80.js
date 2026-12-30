// Sunrise World: the game and Node walk the same (docs/design/CORE_DEV_TOOLS_PRD.md R8, R9). Lantern Cove in the game
// (by the development link), the Lily Falls grid walked by the game's own walking (worldWalk, time moved on by hand in
// 1/20 s frames: the fixed 1/60 s steps inside), and the ground, water and rock at 0.5 m round the falls and cliff:
// each the same as tests/node/fixtures/lily-falls-baseline.json, which tests/node/world-walk.mjs checks Node against.
// Walking changed on purpose: tests\run.ps1 -names steps80 -parallel 1 -record writes the file again from the game.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    window.sunriseNoTour = true;
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.setItem("sunrise-world-steady", "on");
    FB.me = addUser("lin", "lin@drawlab.invalid", "password1");
    worldLinkToOpen = worldLinkFrom("?world=islandPreview&template=lantern&at=42,-47", "localhost");
    await afterLogIn();
    check(await until(() => worldShown && worldGame.map && worldGame.map.id === "islandPreview" && worldWalk && worldShown.settled(), 120000), "Lantern Cove open");
    check(await until(() => worldShown.topAt(42, -44) > 6.5, 30000), "the cliff's own collision loaded (you can stand on its top)");
    const v = worldShown.view;
    const r3 = (n) => (n === null || n === undefined ? null : Math.round(n * 1000) / 1000);
    // (as Node's walker: the stick all the way, the camera behind you, 3 s walking, 1 s standing)
    const walk3 = (dx, dz) => {
      const s = worldWalk.spot();
      v.controls.target.set(s.x, s.y + 1, s.z);
      v.camera.position.set(s.x - dx * 5, s.y + 3, s.z - dz * 5);
      v.controls.update();
      worldWalk.press(0, 1);
      for (let k = 0; k < 60; k++) worldWalk.tick(0, 0.05);
      worldWalk.press(0, 0);
      for (let k = 0; k < 20; k++) worldWalk.tick(0, 0.05);
      return worldWalk.spot();
    };
    const out = { version: 2, area: [27, -54, 58, -33], walks: [], points: [], bumps: [] };
    for (let x = 27; x <= 58; x += 2.5)
      for (let z = -54; z <= -33; z += 2.5) {
        if (!worldWalk.goTo(x, z, 0)) continue;
        const start = worldWalk.spot();
        for (const [dir, [dx, dz]] of Object.entries({ N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] })) {
          worldWalk.goTo(start.x, start.z, 0);
          const s0 = worldWalk.spot();
          const end = walk3(dx, dz);
          out.walks.push({ from: [s0.x, s0.y, s0.z], dir, to: [r3(end.x), r3(end.y), r3(end.z)] });
        }
      }
    for (let x = 27; x <= 58; x += 0.5) for (let z = -54; z <= -33; z += 0.5) out.points.push([x, z, r3(worldShown.groundAt(x, z)), r3(worldShown.wadeAt(x, z)), r3(worldShown.surfaceAt(x, z))]);
    for (const b of worldShown.bumps) if (b.x > 20 && b.x < 65 && b.z > -60 && b.z < -27) out.bumps.push({ x: r3(b.x), z: r3(b.z), r: r3(b.r || 0), hx: r3(b.hx), hz: r3(b.hz), round: r3(b.round), top: r3(b.top), a: b.e ? b.e.a : null });
    out.surfaces = (worldShown.surfaces || []).length;

    // ----- The same as the saved walks -----
    const saved = await (await fetch("/node/fixtures/lily-falls-baseline.json", { cache: "no-store" })).json();
    const off = (a, b) => (a === null) !== (b === null) || (a !== null && Math.abs(a - b) > 0.01);
    const walksOff = out.walks.filter((w, n) => !saved.walks[n] || saved.walks[n].dir !== w.dir || w.to.some((c, k) => off(c, saved.walks[n].to[k])));
    check(out.walks.length === saved.walks.length && walksOff.length === 0, "the game's " + out.walks.length + " walks end as saved (" + saved.walks.length + " saved; " + walksOff.length + " differ" + (walksOff.length ? ": first " + walksOff[0].dir + " from " + walksOff[0].from.map(r3) + " to " + walksOff[0].to : "") + ")");
    const pointsOff = out.points.filter((p, n) => !saved.points[n] || [2, 3, 4].some((k) => off(p[k], saved.points[n][k]))).length;
    check(out.points.length === saved.points.length && pointsOff === 0, "the ground, water and rock at " + out.points.length + " points as saved (" + pointsOff + " differ)");
    // (the final review: the game's shapes round the falls as saved, both ways (refreshBumps' choice of shape is written
    // in the game and in Node: this holds them equal, with world-walk.mjs on Node's side))
    const r3s = (v) => (v === undefined || v === null ? null : Math.round(v * 1000) / 1000);
    const same1 = (a, b) => ["x", "z", "hx", "hz", "round", "top"].every((k) => (a[k] === null || a[k] === undefined) === (b[k] === null || b[k] === undefined) && (a[k] === null || a[k] === undefined || Math.abs(a[k] - b[k]) < 0.011));
    const mine = out.bumps.map((b) => ({ x: r3s(b.x), z: r3s(b.z), r: r3s(b.r || 0), hx: r3s(b.hx), hz: r3s(b.hz), round: r3s(b.round), top: r3s(b.top), a: b.a }));
    const missing = saved.bumps.filter((g) => !mine.some((n) => same1(g, n)));
    const extra = mine.filter((n) => !saved.bumps.some((g) => same1(g, n)));
    check(saved.bumps.length > 0 && !missing.length && !extra.length, "the game's " + mine.length + " shapes round the falls as saved (" + missing.length + " saved not in the game; " + extra.length + " in the game not saved)");
    // (for -record: the whole recording on one line, which run.ps1 writes to the file)
    log("RECORD lily-falls-baseline.json " + JSON.stringify(out));
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack : e);
  }
})();
