// Sunrise World: planting from the hotbar (docs/design/GARDEN_FARM_PRD.md, "The contract: stage H"), on a computer: by
// your field the hotbar is your seeds (each the ripe crop's model with its count; the order set once; rare last with its
// mark; a locked one; the bar's name and line), away your things (1.5 m in after half a second, 3 m out; walking past
// keeps your things); the door's spot measured; where a tap lands (the view's pointAt and hitAt, the garden's
// cropUnder, plotAt's near miss); holding (keys, the pressed slot, the empty plots' outlines, put down every way);
// which plot a tap means (lit on press, the same plot on lift, a tall crop or a tree in front: nothing, a drag or two
// fingers: the camera's, its events never blocked); planting (one call for quick taps, seeds counted with those on their
// way, the words, a refusal reads the farm again, the window waits for plantings, leaving drops the words); More seeds
// and Buy seeds; Build. (steps91: the same on a phone.)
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
    localStorage.removeItem("sunrise-world-hotbar");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const openWin = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    // (✕: the seed picker shuts first, then what you hold goes down, then the window closes)
    const closeWin = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    check(await openWin(), "your farm opens");
    await closeWin();
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    check(await until(() => fieldOf() && g3() && g3().field, 20000), "its field on your island");

    // ----- the farm for these checks: 16 plots (2 planted: a radish growing, corn ripe and tall), seeds of 4 kinds (one
    // locked, one rare) -----
    const me = FB.farms[FB.me.id];
    const G = FAKE_FARM.G;
    const rows = FAKE_FARM.rows;
    me.level = 3;
    me.plots = 16;
    for (let n = 6; n < 16; n++) me.plotRows.push(FAKE_FARM.empty({ plot: n }));
    const crop = (id) => rows.crops.find((c) => c.id === id);
    const now = FAKE_FARM.now();
    Object.assign(FAKE_FARM.empty(me.plotRows[4]), { crop: "veg.radish", started: now - 0.3 * crop("veg.radish").grow * 1000 });
    Object.assign(FAKE_FARM.empty(me.plotRows[5]), { crop: "veg.corn", started: now - 1.1 * crop("veg.corn").grow * 1000 });
    const third = rows.crops.filter((c) => c.level <= 3 && c.for_sale && !["veg.radish", "veg.potato"].includes(c.id)).sort((a, b) => a.sort - b.sort)[0];
    const locked = rows.crops.filter((c) => c.level > 3 && c.for_sale).sort((a, b) => a.level - b.level || a.sort - b.sort)[0];
    me.items = { "seed.veg.radish": 12, "seed.veg.potato": 6, ["seed." + third.id]: 2, ["seed." + locked.id]: 1, "seed.veg.potato~rare": 1 };
    await openWin();
    await closeWin();
    check(await until(() => g3().list.some((p) => p.id === "p5" && p.stage === "ripe") && g3().list.some((p) => p.id === "s16")), "the farm set: 16 plots, a ripe corn on plot 6, straw from plot 17");

    // ----- where you stand: a side of the field you can stand on -----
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
    const standAt = (side, d) => { const f = foot(); const [a, b] = SIDES[side]; const p = toScene(a * (f.hx + d), b * (f.hz + d)); return go(p.x, p.z); };
    // (the side facing away from the cottage: never onto its doormat (that takes you inside))
    const home = (() => { const c = worldShown.entries.find((e) => e.a === "sunrise.cottage"); const f = c && worldShown.footOf(c); return f ? { x: f.x, z: f.z } : null; })();
    const byFar = [0, 1, 2, 3].sort((a, b) => { const f = foot(); const pa = toScene(SIDES[a][0] * (f.hx + 3), SIDES[a][1] * (f.hz + 3)); const pb = toScene(SIDES[b][0] * (f.hx + 3), SIDES[b][1] * (f.hz + 3)); return home ? Math.hypot(pb.x - home.x, pb.z - home.z) - Math.hypot(pa.x - home.x, pa.z - home.z) : 0; });
    const side = byFar.find((s) => [5, 3.1, 2.9, 1.6, 1.4, 1].every((d) => standAt(s, d)) && !worldGame.map.indoor);
    const where = () => JSON.stringify({ map: worldGame.map && worldGame.map.id, session: worldGame.session, indoor: Boolean(worldGame.map && worldGame.map.indoor), same: worldGame.shown === worldShown, things: worldShown.entries.length, spot: worldWalk.spot && [worldWalk.spot().x, worldWalk.spot().z].map((v) => Math.round(v * 10) / 10), field: fieldOf() ? [foot().x, foot().z].map((v) => Math.round(v * 10) / 10) : null });
    check(side !== undefined, "a side of the field to stand on, 1 to 5 m from its edge (side " + side + ", " + where() + ")");
    const away = (d) => { const p = toScene(SIDES[side][0] * (foot().hx + d), SIDES[side][1] * (foot().hz + d)); return go(p.x, p.z); };
    const tickG = (n, dt = 0.1) => { for (let i = 0; i < n; i++) garden().tick(worldGame, dt); };
    const things = () => bar().getAttribute("aria-label") === "Things to put down" && !P().near;
    const seeds = () => bar().getAttribute("aria-label") === "Seeds to plant" && P().near;

    // ----- by the field: the bar is your seeds; away: your things -----
    away(5); tickG(12);
    check(await until(things), "5 m from the field: the hotbar is your things");
    away(1); tickG(2, 0.6);
    check(await until(seeds), "1 m from the field (half a second there): the hotbar is your seeds (\"Seeds to plant\")");
    const keysOrder = () => slots().map((b) => b.dataset.item);
    const want = ["seed.veg.radish", "seed.veg.potato", "seed." + third.id, "seed." + locked.id].sort((a, b) => crop(a.slice(5)).sort - crop(b.slice(5)).sort).concat(["seed.veg.potato~rare"]);
    check(JSON.stringify(keysOrder()) === JSON.stringify(want), "…in the Shop's order, the rare seed last (" + keysOrder().join(", ") + ")");
    const slotOf = (key) => slots().find((b) => b.dataset.item === key);
    const keyOf = (k) => keysOrder().indexOf(k) + 1; // (the order's made again each time you come back: the seeds you chose last first)
    const n1 = want.indexOf("seed.veg.radish") + 1;
    check(slotOf("seed.veg.radish").getAttribute("aria-label") === "Radish seeds: 12 (key " + n1 + ")" && slotOf("seed.veg.radish").querySelector(".worldSlotCount").textContent === "12", "…each slot its name, count and key (\"Radish seeds: 12 (key " + n1 + ")\")");
    const rareSlot = slotOf("seed.veg.potato~rare");
    check(rareSlot.querySelector(".worldSlotMark") && rareSlot.getAttribute("aria-label") === "Rare potato seeds: 1 (key " + want.length + ")", "…the rare seed with the sparkles mark (\"Rare potato seeds: 1\")");
    const lockedSlot = slotOf("seed." + locked.id);
    check(lockedSlot.classList.contains("locked") && lockedSlot.querySelector(".worldSlotLock") && lockedSlot.getAttribute("aria-label") === locked.name + " seeds: from level " + locked.level + " (key " + (want.indexOf("seed." + locked.id) + 1) + ")", "…a seed above your level locked (\"" + locked.name + " seeds: from level " + locked.level + "\")");
    check(await until(() => slots().filter((b) => b.querySelector("img[src]")).length === want.length, 60000), "…each slot the ripe crop's own 3D model, drawn as Build draws its things");
    check(line() && !line().hidden && line().textContent === "Your seeds: pick one, then tap your field" && getComputedStyle(line()).pointerEvents === "none" && line().getAttribute("role") === "status", "…the bar's line says what to do (a polite live region letting taps through) (" + (line() ? JSON.stringify({ hidden: line().hidden, text: line().textContent, pe: getComputedStyle(line()).pointerEvents, display: getComputedStyle(line()).display }) : "no line") + ")");
    check(fieldOf(), "the field still on the island (" + where() + "; " + worldShown.entries.length + " things; fields: " + JSON.stringify(worldShown.entries.filter((e) => e.a === "garden.farm_field").map((e) => e.ref)) + "; the garden's: " + Boolean(g3().field) + ")");
    check(line().previousElementSibling === bar(), "…the line right after the bar (what hides the bar hides it)");
    away(2.9); tickG(2, 0.6);
    check(seeds(), "2.9 m: still your seeds");
    away(3.1); tickG(2, 0.6);
    check(await until(things), "3.1 m: your things again");
    away(1.6); tickG(4, 0.6);
    check(things(), "1.6 m: still your things");
    away(1.4); tickG(2, 0.6);
    check(await until(seeds), "1.4 m: your seeds");
    away(5); tickG(2, 0.6);
    await until(things);
    tickG(6);
    // (walking past: in range under half a second, in one go: no frame between)
    away(1); tickG(3); away(5); tickG(6);
    check(things(), "walking past the field (in range under half a second): your things stay");
    {
      const c = worldShown.entries.find((e) => e.a === "sunrise.cottage");
      const [dx, dz] = worldShown.toScene(c.x + Math.sin(c.r) * 3.2, c.z + Math.cos(c.r) * 3.2);
      const f = foot();
      const lx = Math.abs((dx - f.x) * Math.cos(f.r) - (dz - f.z) * Math.sin(f.r));
      const lz = Math.abs((dx - f.x) * Math.sin(f.r) + (dz - f.z) * Math.cos(f.r));
      const d = Math.hypot(Math.max(0, lx - f.hx), Math.max(0, lz - f.hz));
      check(Number.isFinite(d), "the cottage door's spot (where you come out) is " + d.toFixed(2) + " m from the field's edge: coming out " + (d <= 1.5 ? "turns the bar into your seeds" : "keeps your things"));
    }

    // ----- where a tap lands -----
    away(1); tickG(2, 0.6);
    await until(seeds);
    const v = worldShown.view;
    const look = () => { const f = foot(); const [a, b] = SIDES[side]; const out = toScene(a * (f.hx + 5), b * (f.hz + 5)); v.controls.target.set(f.x, f.y0, f.z); v.camera.position.set(out.x, f.y0 + 6, out.z); v.controls.update(); v.camera.updateMatrixWorld(); };
    look();
    const soilY = () => { const f = foot(); return f.y0 + (f.y1 - f.y0) * (G.FIELD.soil / G.FIELD.height); };
    const plotPoint = (n, ax = 0, az = 0, up = 0) => { const f = foot(); const s = G.spotOf(n); const p = toScene(((s.x + ax) / (G.FIELD.width / 2)) * f.hx, ((s.z + az) / (G.FIELD.depth / 2)) * f.hz); return { x: p.x, y: soilY() + up, z: p.z }; };
    const screenOf = (p) => { const q = new v.THREE.Vector3(p.x, p.y, p.z).project(v.camera); const r = viewCanvas().getBoundingClientRect(); return { nx: q.x, ny: q.y, cx: r.left + ((q.x + 1) / 2) * r.width, cy: r.top + ((1 - q.y) / 2) * r.height }; };
    {
      const p = plotPoint(0);
      const s = screenOf(p);
      const back = worldShown.pointAt(s.nx, s.ny, p.y);
      check(back && Math.hypot(back.x - p.x, back.z - p.z) < 0.02, "pointAt: a plot's middle to the screen and back, within 2 cm (" + (back ? Math.hypot(back.x - p.x, back.z - p.z).toFixed(4) : "none") + " m)");
      const hit = worldShown.hitAt(s.nx, s.ny);
      check(hit && hit.id === "garden.farm_field" && hit.entry === fieldOf(), "hitAt on the field's soil: the field");
      const tall = screenOf(plotPoint(5, 0, 0, 0.7));
      const c = g3().drawn.cropUnder(tall.nx, tall.ny);
      const t = worldShown.hitAt(tall.nx, tall.ny);
      check(c && c.plot === 5 && (!t || c.distance < t.distance), "cropUnder on the ripe corn: its plot, nearer than the field behind");
    }

    // ----- holding seeds -----
    const key = (n) => document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit" + n, key: String(n), bubbles: true }));
    const esc = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    const empties = () => me.plotRows.filter((r) => !r.crop).map((r) => r.plot).sort((a, b) => a - b);
    const cells = () => g3().drawn.outlineCells;
    const LIT = "#ffd23f";
    const NO = "#ff6f59";
    key(n1);
    check(P().held === "seed.veg.radish" && slotOf("seed.veg.radish").getAttribute("aria-pressed") === "true", "key " + n1 + ": you hold radish seeds (the slot pressed)");
    check(/^Tap a plot to plant radish \(12\)$/.test(line().textContent), "…the line: \"" + line().textContent + "\"");
    check(JSON.stringify(cells().map((c) => c.plot).sort((a, b) => a - b)) === JSON.stringify(empties()) && g3().drawn.outlineLayers === 1, "…an outline on each empty plot of yours (" + cells().map((c) => c.plot).join() + "), one layer");
    esc();
    check(!P().held && cells().length === 0 && !P().listening, "Escape: put down (the outlines and the tap's listeners gone)");
    key(n1); key(n1);
    check(!P().held && !cells().length, "the slot again: put down");
    key(n1);
    const n2 = want.indexOf("seed.veg.potato") + 1;
    key(n2);
    check(P().held === "seed.veg.potato" && slotOf("seed.veg.radish").getAttribute("aria-pressed") === "false", "another slot: you hold that instead");
    key(want.indexOf("seed." + locked.id) + 1);
    check(P().held === "seed.veg.potato" && line().textContent === locked.name + " seeds are from level " + locked.level, "a locked slot: says why, holds nothing new");
    bar().style.display = "none";
    key(n1);
    check(P().held === "seed.veg.potato", "with the bar hidden its keys hold nothing");
    bar().style.display = "";
    document.querySelector(".worldPlay").classList.add("talking");
    check(getComputedStyle(line()).display === "none" && getComputedStyle(bar()).display === "none", "the line hides with the bar (talking)");
    document.querySelector(".worldPlay").classList.remove("talking");
    away(5); tickG(2, 0.6);
    check(await until(() => things() && !P().held && !P().listening), "walking away: put down, your things back");
    away(1); tickG(2, 0.6);
    await until(seeds);
    look();
    check(keysOrder()[0] === "seed.veg.potato", "back by the field: the order made again, the seeds you chose last (potato) first");
    key(keyOf("seed.veg.radish"));
    check(P().held === "seed.veg.radish", "…holding radish seeds again");

    // ----- which plot a tap means -----
    let farmCalls = [];
    let late = 0;
    let refuseNext = null;
    const realAct = Server.farmAct.bind(Server);
    Server.farmAct = async (plots, what, cropId, req) => {
      farmCalls.push({ plots: plots.slice(), what, crop: cropId, req });
      if (late) await wait(late);
      if (refuseNext) { const e = refuseNext; refuseNext = null; throw new Error(e); }
      return realAct(plots, what, cropId, req);
    };
    let gets = 0;
    const realGet = Server.farmGet.bind(Server);
    Server.farmGet = (...a) => (gets++, realGet(...a));
    let seen = [];
    const watch = (e) => seen.push({ type: e.type, prevented: e.defaultPrevented });
    window.addEventListener("pointerdown", watch);
    window.addEventListener("pointerup", watch);
    const pe = (type, id, at, kind = "touch") => viewCanvas().dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: at.cx, clientY: at.cy, bubbles: true, cancelable: true, pointerType: kind, isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }));
    const tap = (at, id = 21) => { pe("pointerdown", id, at); pe("pointerup", id, at); };
    const planted = (n) => Boolean((me.plotRows.find((r) => r.plot === n) || {}).crop);
    {
      const at = screenOf(plotPoint(0));
      pe("pointerdown", 22, at);
      check(cells().find((c) => c.plot === 0).color === "#" + LIT.slice(1), "pressing on an empty plot lights it");
      // (let go 4 cm over, on its neighbour, under 8 px away: not the plot pressed)
      const edge0 = screenOf(plotPoint(0, 0.38));
      const edge1 = screenOf(plotPoint(0, 0.42));
      pe("pointercancel", 22, at);
      seen = [];
      pe("pointerdown", 23, edge0);
      pe("pointerup", 23, edge1);
      await wait(600);
      check(Math.hypot(edge1.cx - edge0.cx, edge1.cy - edge0.cy) < 8 && !planted(1), "let go on the neighbouring plot (" + Math.hypot(edge1.cx - edge0.cx, edge1.cy - edge0.cy).toFixed(1) + " px away): nothing planted");
      check(seen.length === 2 && seen.every((e) => !e.prevented) && v.controls.enabled !== false, "the camera's events never blocked (seen after the farm, not prevented; the camera still on)");
    }
    farmCalls = [];
    {
      // (a drag: the camera's; two fingers: the camera's)
      const a = screenOf(plotPoint(2));
      pe("pointerdown", 24, a);
      pe("pointermove", 24, { cx: a.cx + 30, cy: a.cy });
      pe("pointerup", 24, { cx: a.cx + 30, cy: a.cy });
      pe("pointerdown", 25, a);
      pe("pointerdown", 26, { cx: a.cx + 80, cy: a.cy + 40 });
      pe("pointerup", 25, a);
      pe("pointerup", 26, { cx: a.cx + 80, cy: a.cy + 40 });
      await wait(600);
      check(!farmCalls.length && !planted(2), "a drag, and a two-finger touch: nothing planted");
    }
    {
      // (a tall crop in front: its plot, which has a crop: nothing planted; a tree's leaves in front of an empty plot: nothing)
      tap(screenOf(plotPoint(5, 0, 0, 0.7)));
      await wait(500);
      check(!farmCalls.length && line().textContent === "That plot has a crop: harvest it in the Garden", "a tap on the tall corn: its plot, which has a crop (said; nothing planted)");
      check(cells().some((c) => c.plot === 5 && c.color === "#" + NO.slice(1)), "…the plot flashes coral");
      const tree = worldShown.entries.filter((e) => /^nature\.(tree|pine)/.test(e.a)).map((e) => ({ e, f: worldShown.footOf(e) })).filter((t) => t.f.y1 - t.f.y0 > 2)[0];
      if (tree) {
        const p = plotPoint(0);
        const leaf = { x: tree.f.x, y: tree.f.y0 + 0.75 * (tree.f.y1 - tree.f.y0), z: tree.f.z };
        const dir = { x: leaf.x - p.x, y: leaf.y - p.y, z: leaf.z - p.z };
        const len = Math.hypot(dir.x, dir.y, dir.z);
        v.camera.position.set(leaf.x + (dir.x / len) * 6, leaf.y + (dir.y / len) * 6, leaf.z + (dir.z / len) * 6);
        v.camera.lookAt(p.x, p.y, p.z);
        v.camera.updateMatrixWorld();
        const s = screenOf(p);
        const t = worldShown.hitAt(s.nx, s.ny);
        tap(s);
        await wait(600);
        check(t && t.id === tree.e.a && !farmCalls.length && !planted(0), "a tree's leaves in front of an empty plot: hitAt gives the tree (" + (t ? t.id : "none") + "), nothing planted");
        look();
      } else check(false, "a tree on the island to tap through (none found)");
    }

    // ----- planting -----
    const ans = () => until(() => !P().onTheWay.length && !P().gathering, 8000);
    {
      document.activeElement && document.activeElement.blur && document.activeElement.blur();
      slotOf("seed.veg.radish").focus();
      const order0 = keysOrder().join();
      tap(screenOf(plotPoint(0)));
      check(P().onTheWay.includes(0) && cells().find((c) => c.plot === 0).color === "#" + LIT.slice(1), "a tap on an empty plot: on its way, lit");
      check(await until(() => planted(0)) && (await ans()), "…planted (the pretend server)");
      check(await until(() => /^Planted 1 × radish \(11 left\)/.test(line().textContent)), "…the line: \"" + line().textContent + "\"");
      check(await until(() => g3().list.some((p) => p.id === "p0" && p.stage === "seed")), "…its mound drawn on the field");
      check(slotOf("seed.veg.radish").querySelector(".worldSlotCount").textContent === "11" && document.activeElement === slotOf("seed.veg.radish") && keysOrder().join() === order0, "…the slot's count 11, focus kept on it, the order the same");
      check(!cells().some((c) => c.plot === 0), "…its outline gone (not empty now)");
    }
    {
      // (2 seeds left, 3 quick taps: the third not sent, "none left"; its slot stays at 0, opening the Shop)
      key(keyOf("seed." + third.id));
      const orderNow = keysOrder().join();
      farmCalls = [];
      const free = [2, 3, 6];
      for (const n of free) tap(screenOf(plotPoint(n)));
      check(new RegExp("^No " + third.name.toLowerCase() + " seeds left").test(line().textContent), "2 seeds left, 3 quick taps: the third says none left (\"" + line().textContent + "\")");
      await ans();
      check(farmCalls.flatMap((c) => c.plots).length === 2 && planted(2) && planted(3) && !planted(6), "…only 2 sent and planted");
      const emptied = slotOf("seed." + third.id);
      check(emptied && emptied.classList.contains("empty") && emptied.querySelector(".worldSlotCount").textContent === "0" && keysOrder().join() === orderNow, "…its slot stays in its place, at 0");
      emptied.click();
      check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlace[data-place="shop"][aria-pressed="true"]') && farmWin().querySelector('.farmShopTab[data-tab="seeds"][aria-pressed="true"]'), 10000), "…tapping it: the window's Shop, its Seeds tab (stage S1)");
      await wait(800); // (3D started under it: the window drawn again)
      check(document.activeElement === farmWin().querySelector('.farmShopTab[data-tab="seeds"]'), "…focus on the Seeds tab, kept when the window's drawn again (" + (document.activeElement && document.activeElement.className) + ")");
      await closeWin();
      tickG(2, 0.6);
      check(await until(seeds) && !slotOf("seed." + third.id), "the window closed: your seeds again, made again (none of that kind now)");
      look();
      key(keyOf("seed.veg.radish"));
    }
    {
      // (six quick taps: gathered, at most 2 calls, each plot once, all planted, no "Slow down")
      farmCalls = [];
      for (const n of [6, 7, 8, 9, 10, 11]) tap(screenOf(plotPoint(n)));
      check(await until(() => [6, 7, 8, 9, 10, 11].every(planted)) && (await ans()), "6 quick taps: all 6 planted");
      const sent = farmCalls.flatMap((c) => c.plots);
      check(farmCalls.length <= 2 && sent.length === 6 && new Set(sent).size === 6 && new Set(farmCalls.map((c) => c.req)).size === farmCalls.length, "…in " + farmCalls.length + " call(s), each plot once, a request id each");
      check(!/Slow down/.test(line().textContent), "…no \"Slow down\"");
    }
    {
      // (a near miss onto the middle path: the nearest plot)
      farmCalls = [];
      tap(screenOf(plotPoint(1, 0.5)));
      check(await until(() => planted(1)) && (await ans()) && farmCalls[0] && farmCalls[0].plots[0] === 1, "a tap 10 cm onto the path beside plot 2: plot 2 planted");
    }
    {
      tap(screenOf(plotPoint(4)));
      await wait(300);
      check(line().textContent === "That plot has a crop: harvest it in the Garden", "a planted plot: why not, said");
      tap(screenOf(plotPoint(16)));
      await wait(300);
      check(line().textContent === "That plot isn't yours yet: buy it in the Garden", "a plot that isn't yours yet (straw): why not, said");
      await wait(900);
      document.documentElement.classList.add("calmMotion");
      tap(screenOf(plotPoint(4)));
      await wait(100);
      check(!cells().some((c) => c.plot === 4) && !g3().drawn.outlineMoving, "with calm motion: no flash");
      document.documentElement.classList.remove("calmMotion");
    }
    {
      // (a refusal: the server's words, your farm read again)
      const free = empties()[0];
      gets = 0;
      refuseNext = "Slow down a little.";
      tap(screenOf(plotPoint(free)));
      check(await until(() => /Slow down a little/.test(line().textContent)) && (await until(() => gets > 0)), "refused: the server's words, and your farm read again");
    }
    {
      // (the mouse: the plot under it lit, worked out at the next frame)
      const free = empties()[0];
      pe("pointermove", 1, screenOf(plotPoint(free)), "mouse");
      garden().tick(worldGame, 0.016);
      check(P().lit === free && cells().find((c) => c.plot === free).color === "#" + LIT.slice(1), "a mouse over an empty plot lights it");
    }
    {
      // (the window opened mid-planting: it waits, and shows it planted)
      const free = empties()[0];
      late = 800;
      tap(screenOf(plotPoint(free)));
      button().click();
      check(await until(() => farmWin() && farmWin().open && plotEl(free) && /radish/i.test(plotEl(free).getAttribute("aria-label")), 10000) && farmCalls.length > 0, "the Garden button mid-planting: the window opens with it planted");
      check(!P().near && !P().held, "…the seeds put down, the bar your things");
      late = 0;
      // (in the window, choose potato seeds: closed, the order made again, potato first)
      farmWin().querySelector('[data-tool="plant"]').click();
      const pot = () => farmWin().querySelector('.farmPicker [data-seed="veg.potato"]');
      check(await until(pot), "…in the window, the seed picker: potato");
      if (pot()) pot().click();
      await closeWin();
      tickG(2, 0.6);
      check(await until(() => seeds() && keysOrder()[0] === "seed.veg.potato"), "the window closed: the bar your seeds again, potato (chosen there) first (" + JSON.stringify({ near: P().near, order: keysOrder(), items: me.items, win: Boolean(farmWin()) }) + ")");
    }
    {
      // (holding nothing, a tap does nothing)
      farmCalls = [];
      tap(screenOf(plotPoint(empties()[0])));
      await wait(500);
      check(!farmCalls.length && !P().listening, "holding nothing: a tap does nothing");
    }
    {
      // (More seeds opens the picker; Buy seeds the Shop)
      const keep = me.items;
      me.items = Object.fromEntries(rows.crops.filter((c) => c.level <= 3 && c.for_sale).concat(rows.crops.filter((c) => c.level > 3 && c.for_sale).slice(0, 10)).slice(0, 10).map((c) => ["seed." + c.id, 2]));
      await openWin(); await closeWin();
      tickG(2, 0.6);
      check(await until(() => seeds() && slots().length === 9 && slots()[8].dataset.item === "more" && slots()[8].getAttribute("aria-label") === "More seeds (key 9)"), "10 kinds of seeds: 8 and More seeds");
      slots()[8].click();
      check(await until(() => farmWin() && farmWin().open && farmWin().querySelector(".farmPicker") && !farmWin().querySelector(".farmPicker").hidden, 10000), "More seeds: the window's seed picker");
      me.items = {};
      await openWin(); await closeWin();
      tickG(2, 0.6);
      check(await until(() => seeds() && slots().length === 1 && slots()[0].dataset.item === "buy" && slots()[0].getAttribute("aria-label") === "Buy seeds (key 1)"), "no seeds: one slot, Buy seeds");
      slots()[0].click();
      check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlace[data-place="shop"][aria-pressed="true"]') && farmWin().querySelector('.farmShopTab[data-tab="seeds"][aria-pressed="true"]'), 10000), "Buy seeds: the window's Shop, its Seeds tab");
      me.items = keep;
      await openWin(); await closeWin();
      tickG(2, 0.6);
      await until(seeds);
    }
    {
      // (a new set waits while a finger is on the bar)
      // (in one go, no frame between: the test browser's frames take about a second)
      bar().dispatchEvent(new PointerEvent("pointerdown", { pointerId: 40, bubbles: true }));
      away(5); tickG(2, 0.6);
      check(bar().getAttribute("aria-label") === "Seeds to plant" && !P().near, "walking away with a finger on the bar: the bar waits (still your seeds)");
      bar().dispatchEvent(new PointerEvent("pointerup", { pointerId: 40, bubbles: true }));
      check(bar().getAttribute("aria-label") === "Seeds to plant", "…and just after it's let go (half a second)");
      check(await until(() => bar().getAttribute("aria-label") === "Things to put down", 3000), "…then your things");
    }
    {
      // (Build: your things)
      away(1); tickG(2, 0.6);
      await until(seeds);
      key(keyOf("seed.veg.radish"));
      await worldGame.ask("build").enter();
      tickG(2, 0.6);
      check(await until(() => !P().near && !P().held && bar().getAttribute("aria-label") === "Things to put down"), "Build: put down, your things in the hotbar");
      await worldGame.ask("build").leave();
      tickG(2, 0.6);
      check(await until(seeds), "back to Play by the field: your seeds");
    }
    {
      // (leaving mid-planting: the taps sent, nothing said)
      look();
      key(keyOf("seed.veg.radish"));
      const free = empties()[0];
      farmCalls = [];
      tap(screenOf(plotPoint(free)));
      $("worldBack").click();
      check(await until(() => planted(free), 10000) && farmCalls.length === 1, "leaving World mid-planting: the tap still sent (planted)");
    }
    window.removeEventListener("pointerdown", watch);
    window.removeEventListener("pointerup", watch);
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
