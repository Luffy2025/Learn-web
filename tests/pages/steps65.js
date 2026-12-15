// Sunrise World, phase 7: rules: the Adventure tray, the treasure hunt (a chest that opens only when you've talked to the king), talking, quests, the rules editor (World's blocks), a door that opens as you come near, a lamp, a runaway rule stops, Build puts things back, coming back
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
const named = (n) => worldShown.entries.find((e) => e.n === n);
// stand next to a thing (on whichever side is free)
const besides = function (e) {
  const f = worldShown.footOf(e);
  for (const [lx, lz] of [[0, f.hz + 0.55], [f.hx + 0.55, 0], [-f.hx - 0.55, 0], [0, -f.hz - 0.55]])
    if (worldWalk.goTo(f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r))) return true;
  return false;
};
const talkNext = async () => { await until(() => !$("worldTalk").hidden); const words = $("worldTalkWords").textContent; $("worldTalkButtons").querySelector("button").click(); await wait(50); return words; };
const questTexts = () => Array.from(document.querySelectorAll("#worldQuests .worldQuestIsland li")).map((li) => (li.classList.contains("done") ? "✓ " : "") + li.textContent.trim());
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 30000), "World opens");
    document.getElementById("worldApp").scrollIntoView();

    // ----- The Adventure tray, and the treasure hunt -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    document.querySelector('#worldCats [data-cat="adventure"]').click();
    const kinds = ["sunrise.chest", "sunrise.door", "sunrise.lamp", "sunrise.portal", "sunrise.person_knight", "sunrise.person_mage", "sunrise.person_rogue", "sunrise.person_hooded", "sunrise.person_barbarian"];
    check(await until(() => document.querySelector('#worldTray [data-item="example-treasure"]') && kinds.every((k) => document.querySelector('#worldTray [data-item="' + k + '"]'))), "Build → Adventure: a treasure hunt example, a chest, a door, a lamp, a portal, 5 people");
    document.querySelector('#worldTray [data-item="example-treasure"]').click();
    check(await until(() => named("The king") && named("Treasure chest")), "the example: the king and a treasure chest, with their rules");
    check(await until(() => FB.chunks.some((c) => c.data.objects.some((o) => o.n === "The king" && Array.isArray(o.b) && o.b.length === 2)), 6000), "…saved with your island (names and rules)");

    // ----- The rules editor -----
    worldBuilder.select(named("Treasure chest"));
    document.querySelector('#worldThingBar [data-do="rules"]').click();
    check(await until(() => $("worldRulesDialog") && $("worldRulesDialog").open && $("worldRulesName").value === "Treasure chest"), "Rules: its name");
    check(await until(() => document.querySelectorAll("#worldRulesBlocks .mkArea .mkBlock").length >= 4), "…and its blocks (" + document.querySelectorAll("#worldRulesBlocks .mkArea .mkBlock").length + ")");
    check(document.querySelector('#worldRulesBlocks [data-add="w_use"]') && !document.querySelector('#worldRulesBlocks [data-add="jump"]'), "the shelf: World's blocks (not Maker's)");
    const talkTab = Array.from(document.querySelectorAll("#worldRulesBlocks .mkKind")).find((b) => /Talk/.test(b.textContent));
    talkTab.click();
    check(await until(() => document.querySelector('#worldRulesBlocks [data-add="w_say"]')), "Talk: say, ask, quests…");
    $("worldRulesName").value = "Chest of gold";
    $("worldRulesDialog").querySelector(".askButtons .primary").click();
    check(await until(() => named("Chest of gold")), "Done: renamed");
    $("worldUndo").click();
    check(named("Treasure chest") && !named("Chest of gold"), "Undo: its old name again");

    // ----- Play the treasure hunt -----
    worldBuilder.select(null);
    $("worldBuildButton").click();
    check(await until(() => worldMode === "play" && worldAdventure), "Play: the rules start");
    check(await until(() => questTexts().join() === "Talk to the king"), "a quest (from “when the island opens”): Talk to the king");
    // the chest first: locked
    besides(named("Treasure chest"));
    run(3);
    check(await until(() => !$("worldUse").hidden && /Open/.test($("worldUse").textContent)), "next to the chest: Open");
    $("worldUse").click();
    check(/locked/.test(await talkNext()) && !worldShown.actor(named("Treasure chest")).isOpen, "Open: “It's locked. Maybe the king has the key?”");
    check(await until(() => $("worldTalk").hidden), "(Next: the words go)");
    // talk to the king
    besides(named("The king"));
    run(3);
    check(await until(() => !$("worldUse").hidden && /Talk/.test($("worldUse").textContent)), "next to the king: Talk");
    $("worldUse").click();
    check(await until(() => $("worldTalkName").textContent === "The king"), "Talk: the king talks (his name on the words)");
    check(/king of this island/.test(await talkNext()), "“Hello, traveller! I'm the king of this island.”");
    check(/Here's the key/.test(await talkNext()), "“…Here's the key!”");
    check(await until(() => questTexts().join("|") === "✓ Talk to the king|Open the treasure chest"), "quests: Talk to the king ✓, Open the treasure chest");
    check(await until(() => !$("worldBanner").hidden && /Quest done: Talk to the king/.test($("worldBanner").textContent)), "…a big “Quest done”");
    check(worldAdventure.notes().key === 1, "(a note: key = 1)");
    // the chest again: it opens
    besides(named("Treasure chest"));
    run(3);
    await until(() => !$("worldUse").hidden);
    $("worldUse").click();
    check(await until(() => worldShown.actor(named("Treasure chest")).isOpen), "Open: the chest opens! (you talked to the king)");
    check(await until(() => questTexts().includes("✓ Open the treasure chest")), "…quest done: Open the treasure chest");

    // ----- A door that opens as you come near, and a lamp -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    check(!worldShown.actor(named("Treasure chest")).isOpen && $("worldQuests").hidden, "Build: things go back (the chest shut, no quests)");
    const B = (type, f, extra) => { const b = makerNewBlock(type); Object.assign(b.f, f || {}); return Object.assign(b, extra || {}); };
    worldBuilder.pickTray({ id: "sunrise.door", w: 1 });
    await worldBuilder.tapTile(16.5, 22.5);
    const door = worldBuilder.selected();
    worldBuilder.setRules(door, { n: "Front door", b: [{ id: makerId(), x: 0, y: 0, blocks: [B("w_near"), B("w_open")] }] });
    worldBuilder.pickTray({ id: "sunrise.lamp", w: 1 });
    await worldBuilder.tapTile(18.5, 22.5);
    const lamp = worldBuilder.selected();
    worldBuilder.setRules(lamp, { n: "Lamp", b: [{ id: makerId(), x: 0, y: 0, blocks: [B("w_use", { verb: "use" }), B("w_light", { how: "switch" })] }] });
    worldBuilder.pickTray(null);
    worldBuilder.select(null);
    const bumpsClosed = worldShown.bumps.length;
    $("worldBuildButton").click();
    await until(() => worldMode === "play" && worldAdventure);
    worldWalk.goTo(...worldShown.toScene(16.5, 25), Math.PI);
    run(3);
    check(!worldShown.actor(door).isOpen, "the door: shut (far away)");
    worldWalk.goTo(...worldShown.toScene(16.5, 23.0), Math.PI);
    run(3);
    check(await until(() => worldShown.actor(door).isOpen && worldShown.bumps.length === bumpsClosed - 1), "come near: it opens (and you can walk through)");
    besides(lamp);
    run(3);
    await until(() => !$("worldUse").hidden && /Use/.test($("worldUse").textContent));
    $("worldUse").click();
    check(await until(() => worldShown.actor(lamp).isLit), "the lamp: Use: on");
    $("worldUse").click();
    check(await until(() => !worldShown.actor(lamp).isLit), "Use again: off");

    // ----- A rule that would never stop: it's stopped -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    const loop = (inner) => B("w_repeat", { n: 50 }, { body: inner });
    worldBuilder.setRules(lamp, { n: "Lamp", b: [{ id: makerId(), x: 0, y: 0, blocks: [B("w_start"), loop([loop([loop([B("w_add", { n: 1, box: "count" })])])])] }] });
    $("worldBuildButton").click();
    check(await until(() => /ran too long/.test($("worldNote").textContent)), "a rule that runs and runs: stopped, and it says so");
    check(worldWalk && worldShown.view.stats().calls > 0, "(and nothing froze)");

    // ----- Coming back -----
    $("worldBack").click();
    await until(() => !worldShown);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && named("The king") && named("Front door") && Array.isArray(named("The king").b), 30000), "open it again: the king, the chest, the door, their rules");
    check(await until(() => questTexts().join() === "Talk to the king"), "…and the treasure hunt starts again");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
