// Sunrise's Dashboard: the Farm card (docs/design/GARDEN_FARM_PRD.md R2, stage 3c): beside My World's, no number or badge;
// it opens the farm window without World (World's game never started, no Three.js loaded); before update 38 said
// kindly; a double tap opens one window; planting, a panel, the exchange (Sunrise coins said), a friend's farm, Report
// there; closing it puts focus back on the card
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    // (a friend with a farm)
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    check(card() && /Farm/.test(card().textContent) && card().previousElementSibling && card().previousElementSibling.id === "worldCard", "the Dashboard: a Farm card, right after My World's");
    check(!card().querySelector(".worldCardBadge") && !/\d/.test(card().textContent), "…no number or badge on it");
    // (before update 38: said kindly)
    FB.farmOff = true;
    card().click();
    check(await until(() => farmWin() && farmWin().open && /isn't ready on the server/.test(farmWin().textContent), 15000), "before update 38: the farm window says the farm isn't ready on the server yet");
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FB.farmOff = false;
    // (a double tap: one window; World not started, no Three.js loaded)
    card().focus();
    card().click();
    card().click();
    check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000), "the Farm card opens your farm");
    check(document.querySelectorAll("#worldFarm").length === 1, "…a double tap: one window");
    check(!worldGame && !worldShown, "…World never started (no game, no island)");
    check(!performance.getEntriesByType("resource").some((e) => /three\.module|engine3d|features\/garden\/(index|draw)\.js/.test(e.name)), "…no Three.js, no 3D, nothing of World's garden loaded");
    // (planting, a panel, the exchange)
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    farmWin().querySelector('.farmPlot[data-plot="0"]').click();
    await until(() => farmWin().querySelector('.farmPicker [data-seed="veg.radish"]'));
    farmWin().querySelector('.farmPicker [data-seed="veg.radish"]').click();
    check(await until(() => /Planted 1 × Radish/.test(said())), "planting a radish, outside World");
    farmWin().querySelector('[data-place="warehouse"]').click();
    check(await until(() => !farmWin().querySelector(".farmPanel").hidden && /Radish|Potato/.test(farmWin().querySelector(".farmPanel").textContent)), "the warehouse panel");
    // (some farm gold and room: the window read again)
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FB.farms[sam.id].wallet.gold = 50000;
    Object.assign(FB.farms[sam.id], { room: 20, room_at: FAKE_FARM.now() });
    card().focus();
    card().click();
    await until(() => farmWin() && farmWin().open && /50,000 farm gold/.test(farmWin().querySelector(".farmGold").textContent), 15000);
    farmWin().querySelector('[data-place="coins"]').click();
    await until(() => farmWin().querySelector(".farmExchangeGo"));
    farmWin().querySelector(".farmExchangeN").value = "2";
    farmWin().querySelector(".farmExchangeGo").click();
    check(await until(() => /Changed 2,000 farm gold into 2 Sunrise coins/.test(said())), "changing farm gold into Sunrise coins, outside World (" + said() + ")");
    // (a friend's farm, and Report)
    farmWin().querySelector('[data-place="friends"]').click();
    const row = () => farmWin().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    check(await until(() => row()), "Friends: Alex");
    row().querySelector(".farmVisit").click();
    check(await until(() => /Alex's farm/.test(farmWin().querySelector(".farmTitle").textContent)), "visiting Alex's farm in the window");
    farmWin().querySelector(".farmNav .farmBack").click();
    await until(() => row());
    row().querySelector(".farmSafety").open = true;
    row().querySelector(".farmReport").click();
    check(await until(() => document.getElementById("reportDialog") && document.getElementById("reportDialog").open && /Report Alex/.test(document.getElementById("reportTitle").textContent)), "More → Report: Sunrise's own Report window");
    document.getElementById("reportDialog").close();
    // (closing: focus back on the card)
    farmWin().querySelector(".dialogX").click();
    check(await until(() => !farmWin()) && (await until(() => document.activeElement === card(), 2000)), "closing the window: focus back on the Farm card");
    check(!worldGame, "…and World still never started");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
