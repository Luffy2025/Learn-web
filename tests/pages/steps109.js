// Sunrise World: your farm drawn on your home island even when the island's first read of it fails (the product owner,
// 25 December 2026: "when i first enter my iland, my farm and garden all empty i have to click on garden once to bring
// planit animal show up"): the read tried again by itself, within the same visit; the field and its plots drawn with
// no window opened.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-hotbar");
    const kim = addUser("kim", "kim@drawlab.invalid", "password1");
    FB.me = kim;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await Server.farmGet(); // (Kim has a farm already)
    FB.farmMineCalls = 0;
    FB.farmMineFails = 1; // (the island's first read of it fails: a blip)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens on Kim's home island");
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    // (the field drawn: its unbought plots' straw (plots 7 to 24))
    const drawn = () => garden().drawn && garden().drawn.field && garden().drawn.list.some((p) => p.id === "s23");
    check(await until(() => FB.farmMineCalls >= 1, 20000) && !farmWin(), "the island's first read of the farm fails, and no window is open");
    check(await until(() => fieldOf() && drawn(), 25000), "…tried again by itself: the field and its plots drawn (" + FB.farmMineCalls + " reads, 3D " + Boolean(garden().drawn) + ")");
    check(FB.farmMineCalls >= 2 && !farmWin(), "…the read tried again (" + FB.farmMineCalls + " reads), the Garden window never opened");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
