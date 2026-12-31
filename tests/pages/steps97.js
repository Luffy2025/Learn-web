// Sunrise World: the ranch's sheep, cows, pigs, alpacas and room (docs/design/GARDEN_FARM_PRD.md, "The contract: stage
// 5", stage 5a2), on a computer: before update 50 nothing new (two kinds, no Room); the kinds by level (the next one
// locked); room in order (asked first, its places, the meadow's moved in and said; the next locked by level; at most
// 10 places); the Ranch view (the room laid over the paddock's picture, Swap in's chooser, "In the paddock: 10 of 10");
// the words (sheep, a milk bottle, room in level-up cards); 3D (six kinds, one bubble layer, the room's model, each
// kind's height, calm motion still, a far-off bubble's 44 px tap, the ranch's draw calls with all six and full room).
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const R = () => garden().ranch;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70; its own checks after them)
    const asked = [];
    let answer = true;
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), answer);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const view = () => farmWin().querySelector(".farmRanch");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const heads = (box) => [...(box || panel()).querySelectorAll("h4")].map((h) => h.textContent);
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => panel().querySelector('.farmShopTab[data-tab="' + k + '"][aria-pressed="true"]'));
    };
    const ranchTab = () => farmWin().querySelector('.farmBedTab[data-view="ranch"]');
    const showRanch = async () => {
      await open();
      if (!(await until(() => ranchTab()))) return false;
      ranchTab().click();
      return until(() => view() && !view().hidden && view().childElementCount);
    };
    const animalRow = (k) => panel().querySelector('.farmRowItem[data-item="animal.' + k + '"]');
    const roomRow = () => panel().querySelector(".farmRoomItem");
    const sec = () => Math.floor(FAKE_FARM.now() / 1000);
    const U = 60000;

    // ----- the draw calls round the field before the paddock (the same camera after) -----
    check(await open(), "the farm opens");
    const me = FB.farms[sam.id];
    await close();
    const v = worldShown.view;
    const fieldOf = () => worldShown.entries.find((e) => e && e.a === "garden.farm_field" && e.ref === "f");
    check(await until(() => fieldOf(), 20000), "your field beside the cottage");
    const fieldEntry = fieldOf();
    const ff = worldShown.footOf(fieldEntry);
    const aim = () => {
      v.controls.target.set(ff.x, ff.y0, ff.z);
      v.camera.position.set(ff.x + 2, ff.y0 + 30, ff.z + 6);
      v.controls.update();
    };
    document.documentElement.classList.add("calmMotion");
    worldWalk.avatar().root.visible = false;
    aim();
    await wait(1500);
    const before = v.stats();
    worldWalk.avatar().root.visible = true;
    document.documentElement.classList.remove("calmMotion");

    // ----- before update 50: two kinds, no Room -----
    FB.farmRanch2Off = true;
    S().rows = await Server.farmRows();
    me.level = 40;
    me.wallet.gold = 50000000;
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 4; i++) await Server.farmBuyAnimal("chicken", null);
    await open();
    await close();
    // (bought on the server: put down on the island when you're back to playing, as from another device)
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    check(await until(() => R() && R().entry, 20000), "the paddock put down beside the field");
    {
      // (the bubbles built before update 50 (two kinds in the rows): each still its good's own slot in the sheet's six)
      for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: 1 });
      Object.assign(me.ranch, { trough: 30 * U, settled_at: sec() });
      await open();
      await close();
      check(await until(() => R().bubbles === 4, 15000) && R().slots.length === 4 && R().slots.every(([k, s]) => k === "chicken" && s === 0), "before update 50: the chickens' bubbles each the egg's slot (0 of 6): " + JSON.stringify(R().slots));
      for (const a of me.ranch.animals) a.goods = 0;
    }
    await open();
    await shopTab("ranch");
    check(await until(() => animalRow("duck")) && !animalRow("sheep") && !heads().includes("Room") && S().rows.kinds.length === 2, "before update 50: chickens and ducks only, no Room");
    check(/You can have|no animal like that/.test(await Server.farmBuyAnimal("sheep", null).then(() => "", (e) => e.message)), "…a sheep refused (\"There's no animal like that\")");

    // ----- update 50: the kinds by level; room in order -----
    FB.farmRanch2Off = false;
    S().rows = await Server.farmRows();
    me.level = 19;
    await Server.farmBuyAnimal("duck", null); // (the fifth: the meadow)
    await open();
    await shopTab("ranch");
    check(await until(() => animalRow("sheep")) && animalRow("sheep").classList.contains("locked") && /From level 20/.test(animalRow("sheep").textContent) && !animalRow("cow"), "level 19: the sheep locked (from level 20), the next ones not shown yet");
    check(heads().includes("Room") && roomRow() && /A bigger shelter/.test(roomRow().textContent) && /2 more places in your paddock \(6 in all\)/.test(roomRow().textContent) && /410,000 farm gold/.test(roomRow().textContent), "Room: a bigger shelter, 2 more places (6 in all), its price (" + (roomRow() ? roomRow().textContent : "") + ")");
    asked.length = 0;
    roomRow().querySelector(".farmBuyRoom").click();
    const duckName = me.ranch.animals.find((a) => a.kind === "duck").name;
    check(await until(() => me.ranch.room === 1) && /^Buy a bigger shelter for 410,000 farm gold\?/.test(asked[0] || "") && await until(() => new RegExp("^A bigger shelter is in your paddock: 6 places\\. " + duckName + " moved in from the meadow\\.$").test(said())), "bought, asked first: \"" + said() + "\"");
    check(me.ranch.animals.every((a) => a.place === "paddock"), "…the meadow's duck moved in");
    check(await until(() => roomRow() && /A hay barn/.test(roomRow().textContent) && roomRow().classList.contains("locked") && /From level 26/.test(roomRow().textContent)) && /In your paddock: the bigger shelter \(6 places\)/.test(panel().textContent), "next: a hay barn, from level 26; the bigger shelter listed as there");
    // (level 40: every kind, then all the room)
    me.level = 40;
    await open();
    await shopTab("ranch");
    for (const k of ["sheep", "cow", "pig", "alpaca"]) {
      await until(() => animalRow(k) && !animalRow(k).querySelector(".farmBuyAnimal").disabled);
      animalRow(k).querySelector(".farmBuyAnimal").click();
      await until(() => me.ranch.animals.some((a) => a.kind === k));
    }
    check(["sheep", "cow", "pig", "alpaca"].every((k) => me.ranch.animals.some((a) => a.kind === k)) && /^Buy 1 alpaca for /.test(animalRow("alpaca").querySelector(".farmBuyAnimal").getAttribute("aria-label")), "level 40: a sheep, a cow, a pig and an alpaca bought (its spoken name holds its words: \"Buy 1 alpaca\")");
    const meadow0 = me.ranch.animals.filter((a) => a.place === "meadow").map((a) => a.name);
    const b2 = await Server.farmBuyRoom(null);
    const b3 = await Server.farmBuyRoom(null);
    check(me.ranch.room === 3 && b2.bought_room.name === "A hay barn" && b3.bought_room.name === "A second shelter" && me.ranch.animals.every((a) => a.place === "paddock") && b2.moved_in.concat(b3.moved_in).join() === meadow0.join(), "a hay barn and a second shelter: 10 places; the meadow's moved in (" + meadow0.join(", ") + ")");
    check(/all the room it can: 10 places/.test(await Server.farmBuyRoom(null).then(() => "", (e) => e.message)), "a fourth: \"Your paddock has all the room it can: 10 places.\"");
    await open();
    await shopTab("ranch");
    check(/Your paddock has all the room it can: 10 places/.test(panel().textContent) && !roomRow(), "the Shop: all the room it can");

    // ----- the Ranch view: the room over the picture; full, and the meadow's Swap in -----
    for (let i = 0; i < 2; i++) await Server.farmBuyAnimal("chicken", null);
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: a.place === "paddock" ? 1 : 0 });
    Object.assign(me.ranch, { trough: 40 * U, settled_at: sec(), trough_out: null });
    check(await showRanch(), "the Ranch view");
    const over = view().querySelector(".farmPaddockRoom");
    check(over && over.dataset.room === "3" && /farm_paddock_(big_)?room3\.webp/.test(over.src) && view().querySelector(".farmPaddockPic"), "the room laid over the paddock's picture (room 3)");
    check(heads(view()).includes("In the paddock: 10 of 10") && heads(view()).includes("In the meadow: 1"), "In the paddock: 10 of 10; the meadow: 1");
    const meadowCard = () => [...view().querySelectorAll(".farmAnimalCard")].find((c) => c.querySelector(".farmSwapIn"));
    check(meadowCard() && meadowCard().querySelectorAll("button.farmSwap").length === 0, "the meadow's card: one Swap in (no button for each in the paddock)");
    const inId = Number(meadowCard().dataset.rcard);
    meadowCard().querySelector(".farmSwapIn").click();
    const outs = () => [...view().querySelectorAll('[data-rcard="' + inId + '"] .farmSwapPick .farmSwap')];
    check(await until(() => outs().length === 10) && document.activeElement === outs()[0], "Swap in: who goes to the meadow, the 10 in the paddock to choose from, focus on the first");
    const outName = outs()[0].textContent.replace(/ \(\w+\)$/, "");
    check(/^\w+ \((chicken|duck|sheep|cow|pig|alpaca)\)$/.test(outs()[0].textContent), "…each named with its kind (\"" + outs()[0].textContent + "\")");
    outs()[0].click();
    check(await until(() => me.ranch.animals.find((a) => a.id === inId).place === "paddock" && me.ranch.animals.find((a) => a.name === outName).place === "meadow"), "swapped: \"" + said() + "\"");
    check(!/hungry/i.test(farmWin().textContent) && !/sheeps/i.test(farmWin().textContent), "never \"hungry\"; never \"sheeps\"");
    // (the words: a milk bottle, the sheep's wool in the Crop book, room and kinds in level-up cards)
    const cow = me.ranch.animals.find((a) => a.kind === "cow" && a.place === "paddock");
    cow.goods = 1;
    await showRanch();
    view().querySelector('[data-rcard="' + cow.id + '"] .farmCollect').click();
    check(await until(() => /^Collected: 1 milk bottle from /.test(said())), "\"" + said() + "\"");
    const sheep = me.ranch.animals.find((a) => a.kind === "sheep" && a.place === "paddock");
    sheep.goods = 3;
    await showRanch();
    view().querySelector('[data-rcard="' + sheep.id + '"] .farmCollect').click();
    await until(() => /wool bundles/.test(said()));
    place("book").click();
    const woolTile = () => panel().querySelector('.farmBookTile[data-crop="goods.wool"]');
    check(await until(() => woolTile()) && /collected from your sheep$/.test(woolTile().getAttribute("aria-label")), "the Crop book: \"" + (woolTile() ? woolTile().getAttribute("aria-label") : "") + "\"");
    const farmMod = await import("./js/world/features/garden/farm.js");
    farmMod.levelUp([{ level: 26, gold: "0", gems: "0" }]);
    check(/New in the Shop's Ranch tab: a hay barn \(2 more places\)\./.test(farmWin().querySelector(".farmLevelUp").textContent), "level 26's card: a hay barn (2 more places)");
    farmMod.levelUp([{ level: 20, gold: "0", gems: "0" }]);
    check(/New in the Shop's Ranch tab: sheep\./.test(farmWin().querySelector(".farmLevelUp").textContent), "level 20's card: sheep");

    // ----- 3D: six kinds, the bubbles, the room; calm motion; a far-off bubble's tap; the draw calls -----
    for (const a of me.ranch.animals) Object.assign(a, { goods: a.place === "paddock" ? 1 : 0 });
    await open();
    await close();
    check(await until(() => R().kinds.length === 6 && R().roomStep === 3, 15000) && ["chicken", "duck", "sheep", "cow", "pig", "alpaca"].every((k) => R().kinds.includes(k)), "3D: the six kinds, one layer each; the room's model (3)");
    check(await until(() => R().bubbles === 10) && R().layers === 7, "each with its bubble shown: one bubble layer (" + R().layers + " layers in all)");
    const order = { chicken: 0, duck: 1, sheep: 2, cow: 3, pig: 4, alpaca: 5 };
    check(R().slots.length === 10 && R().slots.every(([k, s]) => s === order[k]), "each bubble its good's slot in the sheet (" + R().slots.map(([k, s]) => k + " " + s).join(", ") + ")");
    const hs = R().heights;
    check(hs.cow > hs.pig && hs.alpaca > hs.cow && hs.chicken < hs.sheep, "each kind's own height for its bubble (" + Object.entries(hs).map(([k, h]) => k + " " + h.toFixed(2)).join(", ") + ")");
    check(await until(() => R().merged && /farm_paddock_shelter2$/.test(R().merged.sig) && R().merged.parts === 1), "the room's model drawn with the hay, one shape (" + JSON.stringify(R().merged) + ")"); // (stage 5b2: merged with the decorations had; none yet)
    // (the farm rework, stage 4b: walking, their legs swing (on the graphics card: the animals' materials built with it, their
    // shadows' too); calm motion: none)
    for (let i = 0; i < 30; i++) garden().tick(worldGame, 0.1);
    check(await until(() => R().swings.some((w) => w > 0.5) && R().legDepths >= 6, 10000), "walking, their legs swing (" + R().swings.join(", ") + "; " + R().legDepths + " shadow materials swinging too)");
    document.documentElement.classList.add("calmMotion");
    const pos = () => R().animals.map((a) => a.u.toFixed(3) + "," + a.v.toFixed(3)).join("|");
    const p1 = pos();
    for (let i = 0; i < 20; i++) garden().tick(worldGame, 0.1);
    check(pos() === p1 && R().swings.every((w) => w === 0), "calm motion: they stay still, their legs too (" + R().swings.join(", ") + ")");
    {
      // (a far-off bubble: tapped 15 px off its middle (the 44 px target), with the camera 12 m away: collected)
      const pf = worldShown.footOf(R().entry);
      const a = R().animals.find((x) => x.kind === "chicken");
      const x = pf.x + a.u * Math.cos(pf.r) + a.v * Math.sin(pf.r);
      const z = pf.z - a.u * Math.sin(pf.r) + a.v * Math.cos(pf.r);
      v.controls.target.set(x, pf.y0, z);
      v.camera.position.set(x + 7, pf.y0 + 8, z + 7);
      v.controls.update();
      v.camera.updateMatrixWorld();
      const q = new v.THREE.Vector3(x, pf.y0 + 0.03 + hs.chicken + 0.14, z).project(v.camera);
      const r = document.getElementById("worldCanvas").getBoundingClientRect();
      const pt = { clientX: r.left + ((q.x + 1) / 2) * r.width + 15, clientY: r.top + ((1 - q.y) / 2) * r.height };
      const ev = (type) => document.getElementById("worldCanvas").dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 44, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt)));
      const e0 = me.items["goods.egg"] || 0;
      ev("pointerdown");
      ev("pointerup");
      check(await until(() => (me.items["goods.egg"] || 0) === e0 + 1, 8000), "a far-off chicken's bubble tapped 15 px off its middle: collected");
    }
    {
      for (const a of me.ranch.animals) Object.assign(a, { goods: a.place === "paddock" ? 1 : 0 });
      await open();
      await close();
      await until(() => R().bubbles === 10);
      worldWalk.avatar().root.visible = false;
      aim();
      await wait(1500);
      const after = v.stats();
      worldWalk.avatar().root.visible = true;
      const calls = after.calls - before.calls;
      log("info", "the ranch (paddock, hay, room, six kinds, ten bubbles): " + calls + " draws and " + (after.triangles - before.triangles) + " triangles more");
      check(calls <= 14, "the ranch's draw calls with all six kinds and full room: " + calls + " (14)");
      check(R().legShader, "…drawn: the animals' materials built with the legs' swing"); // (stage 4b)
      // (stage 4b, its task review: an alpaca held where it stands, drawn from its side with its legs at rest and then
      // swung (its walk set by hand between the two pictures, nothing moving in between): its legs' pixels change, its
      // body's don't)
      const T = v.THREE;
      const mesh = v.scene.children.find((m) => m.name === "garden-animals" && m.geometry.getAttribute("walk") && (m.geometry.boundingBox || m.geometry.computeBoundingBox() || m.geometry.boundingBox).max.y > 0.7);
      const mat = new T.Matrix4();
      mesh.getMatrixAt(0, mat);
      const keptMatrix = mat.clone();
      // (lifted 50 m up into the open sky for the two pictures (never behind its shelter or the fence), put back after)
      mat.elements[13] += 50;
      mesh.setMatrixAt(0, mat);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false; // (its sphere stays round the paddock)
      const p = new T.Vector3().setFromMatrixPosition(mat);
      const sideV = new T.Vector3(1, 0, 0).transformDirection(mat);
      const cam = new T.PerspectiveCamera(25, 1, 0.1, 20);
      cam.position.copy(p).addScaledVector(sideV.normalize(), 2.5).add(new T.Vector3(0, 0.4, 0));
      cam.lookAt(p.x, p.y + 0.4, p.z);
      cam.updateMatrixWorld();
      const walk = mesh.geometry.getAttribute("walk");
      const kept = [walk.array[0], walk.array[1]];
      const shot = (ph, amount) => {
        walk.array[0] = ph;
        walk.array[1] = amount;
        walk.needsUpdate = true;
        const rt = new T.WebGLRenderTarget(64, 64);
        const was = v.renderer.getRenderTarget();
        v.renderer.setRenderTarget(rt);
        v.renderer.render(v.scene, cam);
        const px = new Uint8Array(4 * 64 * 64);
        v.renderer.readRenderTargetPixels(rt, 0, 0, 64, 64, px);
        v.renderer.setRenderTarget(was);
        rt.dispose();
        return px;
      };
      const still = shot(0, 0);
      const swung = shot(Math.PI / 2, 0.35);
      [walk.array[0], walk.array[1]] = kept;
      walk.needsUpdate = true;
      mesh.setMatrixAt(0, keptMatrix);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = true;
      // (rows from the bottom: the legs about 0 to 0.3 m up (rows 9 to 26), the body and neck 0.45 to 0.8 m (rows 34 to 46))
      const changed = (r0, r1) => { let n = 0; for (let y = r0; y <= r1; y++) for (let x = 0; x < 64; x++) { const i = 4 * (y * 64 + x); if (Math.abs(still[i] - swung[i]) + Math.abs(still[i + 1] - swung[i + 1]) + Math.abs(still[i + 2] - swung[i + 2]) > 30) n++; } return n; };
      const filled = (px) => { let n = 0; for (let i = 0; i < 64 * 64; i++) if (Math.abs(px[4 * i] - px[0]) + Math.abs(px[4 * i + 1] - px[1]) + Math.abs(px[4 * i + 2] - px[2]) > 30) n++; return n; };
      log("info", "the held alpaca's pictures: " + filled(still) + " and " + filled(swung) + " pixels not sky; it at " + [p.x, p.y, p.z].map((n) => n.toFixed(2)).join(", ") + ", " + mesh.count + " of its kind, walk " + kept.join(","));
      const legsMoved = changed(9, 26);
      const bodyMoved = changed(34, 46);
      check(legsMoved >= 8 && bodyMoved <= Math.max(2, legsMoved / 10), "an alpaca held still: its legs swung in the picture, its body not (" + legsMoved + " pixels of its legs changed, " + bodyMoved + " of its body)");
    }
    document.documentElement.classList.remove("calmMotion");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
