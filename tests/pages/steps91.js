// Sunrise World: planting from the hotbar on a phone (390 × 844; docs/design/GARDEN_FARM_PRD.md, "The contract: stage
// H"; steps90 does the rest on a computer): by your field the bar is your seeds, it and its line fit the screen on one
// line each, the bar scrolls sideways and keeps the slot you hold in view; a finger's tap on a plot plants it.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const P = () => garden().planting;
const g3 = () => garden().drawn;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
const bar = () => document.getElementById("worldHotbar");
const line = () => document.getElementById("worldHotbarSays");
const slots = () => [...bar().querySelectorAll(".worldSlot")];
const viewCanvas = () => document.getElementById("worldCanvas");
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(innerWidth < 600, "a phone-sized window: the phone layout (" + innerWidth + " × " + innerHeight + "; the test browser goes no narrower)");
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const openWin = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    check(await openWin(), "your farm opens");
    const me = FB.farms[FB.me.id];
    const rows = FAKE_FARM.rows;
    const G = FAKE_FARM.G;
    // (seeds of 9 kinds: the bar wider than the phone, so it scrolls)
    me.level = 40;
    me.items = Object.fromEntries(rows.crops.filter((c) => c.level <= 40 && c.for_sale && !(c.harvests > 1)).sort((a, b) => a.sort - b.sort).slice(0, 9).map((c) => ["seed." + c.id, 3]));
    await openWin();
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    check(await until(() => fieldOf() && g3() && g3().field, 20000), "its field on your island");
    const foot = () => worldShown.footOf(fieldOf());
    const toScene = (lx, lz) => { const f = foot(); return { x: f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), z: f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r) }; };
    const SIDES = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    // (stand somewhere: goTo moves the camera by how far you went from where you were last drawn, so several in a row,
    // with no frame between, would carry it off the island: it's put back over you each time)
    const go = (x, z) => {
      const ok = worldWalk.goTo(x, z, 0);
      const me = worldWalk.spot();
      const c = worldShown.view;
      c.controls.target.set(me.x, me.y + 0.8, me.z);
      c.camera.position.set(me.x + 3, me.y + 7, me.z + 8);
      c.controls.update();
      c.camera.updateMatrixWorld();
      return ok;
    };
    const at = (s, d) => toScene(SIDES[s][0] * (foot().hx + d), SIDES[s][1] * (foot().hz + d));
    // (the side facing away from the cottage: never onto its doormat (that takes you inside))
    const home = (() => { const c = worldShown.entries.find((e) => e.a === "sunrise.cottage"); const f = c && worldShown.footOf(c); return f ? { x: f.x, z: f.z } : null; })();
    const byFar = [0, 1, 2, 3].sort((a, b) => (home ? Math.hypot(at(b, 3).x - home.x, at(b, 3).z - home.z) - Math.hypot(at(a, 3).x - home.x, at(a, 3).z - home.z) : 0));
    const side = byFar.find((s) => go(at(s, 1).x, at(s, 1).z) && !worldGame.map.indoor);
    check(side !== undefined, "a side of the field to stand on, 1 m from it");
    for (let i = 0; i < 2; i++) garden().tick(worldGame, 0.6);
    check(await until(() => P().near && bar().getAttribute("aria-label") === "Seeds to plant" && slots().length === 9), "by the field: the bar is your seeds (9 kinds)");
    const box = bar().getBoundingClientRect();
    const words = line().getBoundingClientRect();
    check(box.left >= 0 && box.right <= innerWidth && bar().scrollWidth > bar().clientWidth, "the bar fits the screen and scrolls sideways (" + Math.round(box.width) + " px, " + bar().scrollWidth + " px of slots)");
    check(!line().hidden && words.left >= 0 && words.right <= innerWidth && words.bottom <= box.top && words.height < 40, "its line fits on one line, just above it (" + Math.round(words.width) + " × " + Math.round(words.height) + " px)");
    check(bar().scrollLeft === 0, "…the bar starts at its first slot");
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit9", key: "9", bubbles: true }));
    const held = slots()[8];
    const hb = held.getBoundingClientRect();
    check(P().held === held.dataset.item && held.getAttribute("aria-pressed") === "true" && hb.left >= box.left - 1 && hb.right <= box.right + 1, "holding the 9th slot's seeds: it scrolled into view");
    check(line().getBoundingClientRect().right <= innerWidth && /^Tap a plot to plant /.test(line().textContent), "…the line (\"" + line().textContent + "\") still fits");
    // (a finger's tap on an empty plot)
    const v = worldShown.view;
    const f = foot();
    const out = at(side, 5);
    v.controls.target.set(f.x, f.y0, f.z);
    v.camera.position.set(out.x, f.y0 + 6, out.z);
    v.controls.update();
    v.camera.updateMatrixWorld();
    const free = me.plotRows.find((r) => !r.crop).plot;
    const s = G.spotOf(free);
    const p = toScene((s.x / (G.FIELD.width / 2)) * f.hx, (s.z / (G.FIELD.depth / 2)) * f.hz);
    const q = new v.THREE.Vector3(p.x, f.y0 + (f.y1 - f.y0) * (G.FIELD.soil / G.FIELD.height), p.z).project(v.camera);
    const r = viewCanvas().getBoundingClientRect();
    const pt = { clientX: r.left + ((q.x + 1) / 2) * r.width, clientY: r.top + ((1 - q.y) / 2) * r.height };
    check(pt.clientX > 0 && pt.clientX < innerWidth && pt.clientY > 0 && pt.clientY < innerHeight, "the plot on the phone's screen (" + Math.round(pt.clientX) + ", " + Math.round(pt.clientY) + ")");
    const ev = (type) => viewCanvas().dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 31, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt)));
    ev("pointerdown");
    ev("pointerup");
    check(await until(() => (me.plotRows.find((x) => x.plot === free) || {}).crop === held.dataset.item.slice(5), 10000), "a finger's tap on an empty plot plants it");
    check(await until(() => /^Planted 1 × /.test(line().textContent)), "…said in the line (\"" + line().textContent + "\")");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
